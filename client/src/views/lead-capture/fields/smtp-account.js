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

import EnumFieldView from 'views/fields/enum';
const logger = console;

export default class extends EnumFieldView {

    /**
     * @private
     * @type {string}
     */
    dataUrl = 'LeadCapture/action/smtpAccountDataList'

    getAttributeList() {
		logger.info('>>> Entering getAttributeList()');
		logger.info('<<< Exiting getAttributeList()');
        return [this.name, 'inboundEmailId'];
    }

    data() {
		logger.info('>>> Entering data()');
        const data = super.data();

        data.valueIsSet = this.model.has('inboundEmailId');
        data.isNotEmpty = this.model.has('inboundEmailId');

        data.value = this.getValueForDisplay();

        data.valueTranslated = data.value != null ? this.translatedOptions[data.value] : undefined;

		logger.info('<<< Exiting data()');
        return data;
    }

    setupOptions() {
		logger.info('>>> Entering setupOptions()');
        super.setupOptions();

        this.params.options = [];
        this.translatedOptions = {};

		logger.debug(`setupOptions(): this.translatedOptions → ${this.translatedOptions}`);
        this.params.options.push('');

        if (!this.loadedOptionList) {
            if (this.model.get('inboundEmailId')) {
                const item = 'inboundEmail:' + this.model.get('inboundEmailId');
				logger.debug(`setupOptions(): item → ${item}`);

                this.params.options.push(item);

                this.translatedOptions[item] =
                    (this.model.get('inboundEmailName') || this.model.get('inboundEmailId')) +
                    ' (' + this.translate('group', 'labels', 'MassEmail') + ')';
            }
        } else {
            this.loadedOptionList.forEach(item => {
                this.params.options.push(item);

                this.translatedOptions[item] =
                    (this.loadedOptionTranslations[item] || item) +
                    ' (' + this.translate('group', 'labels', 'MassEmail') + ')';
            });
        }

        this.translatedOptions[''] =
            this.getConfig().get('outboundEmailFromAddress') +
            ' (' + this.translate('system', 'labels', 'MassEmail') + ')';
			logger.info('<<< Exiting setupOptions()');
    }

    getValueForDisplay() {
		logger.info('>>> Entering getValueForDisplay()');
        if (!this.model.has(this.name)) {
            if (this.model.has('inboundEmailId')) {
                if (this.model.get('inboundEmailId')) {
                    return 'inboundEmail:' + this.model.get('inboundEmailId');
                } else {
                    return '';
                }
            } else {
                return '';
            }
        }

		logger.info('<<< Exiting getValueForDisplay()');
        return this.model.get(this.name);
    }

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        if (
            this.getAcl().checkScope('MassEmail', 'create') ||
            this.getAcl().checkScope('MassEmail', 'edit')
        ) {
            Espo.Ajax.getRequest(this.dataUrl).then(dataList => {
                if (!dataList.length) {
                    return;
                }

                this.loadedOptionList = [];

				logger.debug(`setup(): this.loadedOptionList → ${this.loadedOptionList}`);
                this.loadedOptionTranslations = {};
                this.loadedOptionAddresses = {};
				logger.debug(`setup(): this.loadedOptionTranslations → ${this.loadedOptionTranslations}`);
                this.loadedOptionFromNames = {};

				logger.debug(`setup(): this.loadedOptionAddresses → ${this.loadedOptionAddresses}`);
                dataList.forEach(item => {
                    this.loadedOptionList.push(item.key);
					logger.debug(`setup(): this.loadedOptionFromNames → ${this.loadedOptionFromNames}`);

                    this.loadedOptionTranslations[item.key] = item.emailAddress;
                    this.loadedOptionAddresses[item.key] = item.emailAddress;
                    this.loadedOptionFromNames[item.key] = item.fromName || '';
                });

                this.setupOptions();
                this.reRender();
            });
			logger.info('<<< Exiting setup()');
        }
    }

    fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_137 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_137} ms`);
        const data = {};
        const value = this.$element.val();

		logger.debug(`fetch(): value → ${value}`);
        data[this.name] = value;

        if (!value || value === '') {
            data.inboundEmailId = null;
            data.inboundEmailName = null;
        } else {
            const arr = value.split(':');
			logger.debug(`fetch(): arr → ${arr}`);

            if (arr.length > 1) {
                data.inboundEmailId = arr[1];
                data.inboundEmailName = this.translatedOptions[data.inboundEmailId] || data.inboundEmailId;
            }
        }

		logger.info('<<< Exiting fetch()');
        return data;
    }
}
