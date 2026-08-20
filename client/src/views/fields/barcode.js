/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

import VarcharFieldView from 'views/fields/varchar';
const logger = console;

let JsBarcode;
let QRCode;

class BarcodeFieldView extends VarcharFieldView {

    type = 'barcode'

    listTemplate = 'fields/barcode/detail'
    detailTemplate = 'fields/barcode/detail'

    setup() {
		logger.debug('>>> Entering setup()');
        this.validations.push('valid');

        let maxLength = 255;

        // noinspection SpellCheckingInspection
        switch (this.params.codeType) {
            case 'EAN2':
                maxLength = 2; break;
            case 'EAN5':
                maxLength = 5; break;
            case 'EAN8':
                maxLength = 8; break;
            case 'EAN13':
                maxLength = 13; break;
            case 'UPC':
                maxLength = 12; break;
            case 'UPCE':
                maxLength = 11; break;
            case 'ITF14':
                maxLength = 14; break;
            case 'pharmacode':
                maxLength = 6; break;
        }

        this.params.maxLength = maxLength;

        // noinspection SpellCheckingInspection
        if (this.params.codeType !== 'QRcode') {
            this.isSvg = true;

            this.wait(
                Espo.loader.requirePromise('lib!jsbarcode')
                    .then(lib => JsBarcode = lib)
            );
        }
        else {
			logger.debug(`setup(): this.isSvg → ${this.isSvg}`);
            this.wait(
                Espo.loader.requirePromise('lib!qrcodejs')
                    .then(lib => QRCode = lib)
            );
        }

        super.setup();

        $(window).on('resize.' + this.cid, () => {
            if (!this.isRendered()) {
                return;
            }

            this.controlWidth();
        });

        this.listenTo(this.recordHelper, 'panel-show', () => this.controlWidth());
		logger.debug('<<< Exiting setup()');
    }


    data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.isSvg = this.isSvg;
		logger.debug(`data(): data.isSvg → ${data.isSvg}`);

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting data()');
        return data;
    }

    onRemove() {
		logger.debug('>>> Entering onRemove()');
        $(window).off('resize.' + this.cid);
		logger.debug('<<< Exiting onRemove()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.isListMode() || this.isDetailMode()) {
            const value = this.model.get(this.name);
			logger.debug(`afterRender(): value → ${value}`);

            if (value) {
                // noinspection SpellCheckingInspection
                if (this.params.codeType === 'QRcode') {
                    this.initQrcode(value);
                }
                else {
                    const $barcode = $(this.getSelector() + ' .barcode');

                    if ($barcode.length) {
                        this.initBarcode(value);
                    }
                    else {
                        // SVG may be not available yet (in webkit).
                        setTimeout(() => {
                            this.initBarcode(value);
                            this.controlWidth();
                        }, 100);
                    }

                }
            }

            this.controlWidth();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    initQrcode(value) {
		logger.debug(`>>> Entering initQrcode(value=${value})`);
        let size = 128;

        if (value.length > 192) {
            size *= 2;
        }

        if (this.isListMode()) {
            size = 64;
        }

        const containerWidth = this.$el.width();
		logger.debug(`initQrcode(value=${value}): containerWidth → ${containerWidth}`);

        if (containerWidth < size && containerWidth) {
            size = containerWidth;
        }

        const $barcode = this.$el.find('.barcode');

        const init = (level) => {
			logger.debug(`>>> Entering init(level=${level})`);
            const options = {
                text: value,
                width: size,
                height: size,
                colorDark: '#000000',
                colorLight: '#ffffff',
                correctLevel: level || QRCode.CorrectLevel.H,
            };

            new QRCode($barcode.get(0), options);
			logger.debug(`<<< Exiting init(level=${level})`);
        };

        try {
            init();
        }
        catch (e) {
            try {
                $barcode.empty();

                init(QRCode.CorrectLevel.L);
            }
            catch (e) {
                console.error(this.name + ': ' + e.message);
				logger.debug(`<<< Exiting initQrcode(value=${value})`);
            }
        }
    }

    initBarcode(value) {
		logger.debug(`>>> Entering initBarcode(value=${value})`);
        const factor = this.getThemeManager().getFontSizeFactor();

		logger.debug(`initBarcode(value=${value}): factor → ${factor}`);
        try {
            JsBarcode(this.getSelector() + ' .barcode', value, {
                format: this.params.codeType,
                height: 50 * factor,
                fontSize: 14 * factor,
                margin: 0,
                lastChar: this.params.lastChar,
            });
        }
        catch (e) {
            console.error(this.name, e);
			logger.debug(`<<< Exiting initBarcode(value=${value})`);
        }
    }

    controlWidth() {
		logger.debug('>>> Entering controlWidth()');
        this.$el.find('.barcode').css('max-width', this.$el.width() + 'px');
		logger.debug('<<< Exiting controlWidth()');
    }

    // noinspection JSUnusedGlobalSymbols
    validateValid() {
		logger.debug('>>> Entering validateValid()');
        if (this.params.codeType === 'QRcode') {
            return;
        }

        const value = this.model.get(this.name);
		logger.debug(`validateValid(): value → ${value}`);

        if (!value) {
            return;
        }

        let isValid;

        try {
            JsBarcode({}, value, {
                format: this.params.codeType,
                lastChar: this.params.lastChar,
                valid: valid => isValid = valid,
            });
        }
        catch (e) {
			logger.error('Exception in validateValid():', e.message, e);
            return true;
        }

        if (isValid) {
            return;
        }

        const msg = this.translate('barcodeInvalid', 'messages')
            .replace('{field}', this.getLabelText())
            .replace('{type}', this.params.codeType);

		logger.debug(`validateValid(): msg → ${msg}`);
        this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateValid()');
        return true;
    }
}

export default BarcodeFieldView;
