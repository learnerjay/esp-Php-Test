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

/** @module views/fields/url */

import VarcharFieldView, {VarcharOptions, VarcharParams} from 'views/fields/varchar';
const logger = console;
import {BaseViewSchema, FieldValidator} from 'views/fields/base';


/**
 * Parameters.
 */
export interface UrlParams extends VarcharParams {
    /**
     * A max length.
     */
    maxLength?: number;
    /**
     * Required.
     */
    required?: boolean;
    /**
     * To display a copy-to-clipboard button.
     */
    copyToClipboard?: boolean;
    /**
     * To strip.
     */
    strip?: boolean;
    /**
     * Require protocol.
     * @since 10.0
     */
    protocolRequired?: boolean;
}

export interface UrlOptions extends VarcharOptions {}

/**
 * A URL field.
 *
 */
class UrlFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends UrlOptions = UrlOptions,
    P extends UrlParams = UrlParams,
> extends VarcharFieldView<S, O, P> {

    readonly type: string = 'url'

    protected listTemplate = 'fields/url/list'
    protected detailTemplate = 'fields/url/detail'
    protected defaultProtocol = 'https:'

    protected validations: (FieldValidator | string)[] = [
        'required',
        'valid',
        'maxLength',
    ]

    protected noSpellCheck: boolean = true
    protected optionalProtocol: boolean = true

    readonly DEFAULT_MAX_LENGTH = 255

    protected data(): Record<string, unknown> {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.url = this.getUrl();

		logger.debug('<<< Exiting data()');
        return data;
    }

    protected setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        if (this.params.protocolRequired) {
            this.optionalProtocol = false;
			logger.debug(`setup(): this.optionalProtocol → ${this.optionalProtocol}`);
        }
    }

    protected afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.isEditMode()) {
            this.$element?.on('change', () => {
                const value = (this.$element?.val() || '') as string;
				logger.debug(`afterRender(): value → ${value}`);

                const parsedValue = this.parse(value);
				logger.debug(`afterRender(): parsedValue → ${parsedValue}`);

                if (parsedValue === value) {
                    return;
                }

                const decoded = parsedValue ? this.decodeURI(parsedValue) : '';
				logger.debug(`afterRender(): decoded → ${decoded}`);

                this.$element?.val(decoded);
            });
			logger.debug('<<< Exiting afterRender()');
        }
    }

    protected getValueForDisplay(): string | null {
		logger.debug('>>> Entering getValueForDisplay()');
        const value = this.model.get(this.name);
		logger.debug(`getValueForDisplay(): value → ${value}`);

		logger.debug('<<< Exiting getValueForDisplay()');
        return value ? this.decodeURI(value) : null;
    }

    private decodeURI(value: string): string {
        try {
            return decodeURI(value);
        } catch (e) {
			logger.debug(`>>> Entering decodeURI(value=${value})`);
            console.warn(`Malformed URI ${value}.`);

			logger.debug(`<<< Exiting decodeURI(value=${value})`);
            return value;
        }
    }

    protected parse(value: string): string {
        value = value.trim();

        if (this.params.strip && !this.params.protocolRequired) {
			logger.debug(`>>> Entering parse(value=${value})`);
			logger.debug(`<<< Exiting parse(value=${value})`);
            value = this.strip(value);
        }

        try {
            if (value === decodeURI(value)) {
                value = encodeURI(value);
            }
        } catch (e) {
            console.warn(`Malformed URI ${value}.`);

            return value;
        }

        return value;
    }

    private strip(value: string): string {
        if (value.indexOf('//') !== -1) {
			logger.debug(`>>> Entering strip(value=${value})`);
			logger.debug(`<<< Exiting strip(value=${value})`);
            value = value.substring(value.indexOf('//') + 2);
        }

        value = value.replace(/\/+$/, '');

		logger.debug(`strip(value=${value}): value → ${value}`);
        return value;
    }

    protected getUrl(): string {
        let url = this.model.get(this.name);
		logger.debug(`getUrl(): url → ${url}`);

        if (url && url !== '') {
			logger.debug('>>> Entering getUrl()');
            if (url.indexOf('//') === -1) {
                url = this.defaultProtocol + '//' + url;
			logger.debug('<<< Exiting getUrl()');
            }

            return url;
        }

        return url;
    }

    validateValid() {
		logger.debug('>>> Entering validateValid()');
        const value = this.model.get(this.name);

		logger.debug(`validateValid(): value → ${value}`);
        if (!value) {
            return false;
        }

        if (this.isValid(value)) {
            return false;
        }

        const msg = this.translate('fieldInvalid', 'messages')
            .replace('{field}', this.getLabelText());

		logger.debug(`validateValid(): msg → ${msg}`);
        this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateValid()');
        return true;
    }

    private isValid(value: string): boolean {
        if (!this.optionalProtocol) {
            try {
                new URL(value);

                return true;
            } catch (e) {
                return false;
            }
        }

        const pattern = this.getMetadata().get(['app', 'regExpPatterns', 'uriOptionalProtocol', 'pattern']) as string;

        const regExp = new RegExp('^' + pattern + '$');

        if (regExp.test(value)) {
            return true;
        }

        return false;
    }

    // noinspection JSUnusedGlobalSymbols
    validateMaxLength() {
		logger.debug('>>> Entering validateMaxLength()');
        const maxLength = this.params.maxLength || this.DEFAULT_MAX_LENGTH;

        const value = this.model.get(this.name);
		logger.debug(`validateMaxLength(): value → ${value}`);

        if (!value || !value.length) {
            return false;
        }

        if (value.length <= maxLength) {
            return false;
        }

        const msg = this.translate('fieldUrlExceedsMaxLength', 'messages')
            .replace('{maxLength}', maxLength.toString())
            .replace('{field}', this.getLabelText());

		logger.debug(`validateMaxLength(): msg → ${msg}`);
        this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateMaxLength()');
        return true;
    }

    fetch(): Record<string, any> {
        const data = super.fetch();

		const _start_fetch = Date.now();
        const value = data[this.name];

        if (!value) {
			logger.debug('>>> Entering fetch()');
			logger.debug('<<< Exiting fetch()');
            return data;
        }

        data[this.name] = this.parse(value);

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        return data;
    }
}

export default UrlFieldView;
