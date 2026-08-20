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

/** @module views/fields/decimal */

import IntFieldView from 'views/fields/int';
const logger = console;
import {BaseOptions, BaseParams, BaseViewSchema, FieldValidator} from 'views/fields/base';

export interface DecimalParams extends BaseParams {
    /**
     * A min value.
     */
    min?: string;
    /**
     * A max value.
     */
    max?: string;
    /**
     * Required.
     */
    required?: boolean;
    /**
     * Disable formatting.
     */
    disableFormatting?: boolean;
    /**
     * Decimal places.
     */
    decimalPlaces?: number | null;
}

export interface DecimalOptions extends BaseOptions {}

/**
 * A decimal field.
 */
class DecimalFieldView<
    S extends BaseViewSchema,
    O extends DecimalOptions,
    P extends DecimalParams,
> extends IntFieldView<S, O, P, string> {

    readonly type: string = 'decimal'

    protected editTemplate = 'fields/float/edit'

    protected decimalMark = '.'
    protected decimalPlacesRawValue = 10

    private decimalPlaces: number | null

    protected validations: (FieldValidator | string)[] = [
        'required',
        'range',
    ]

    protected setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        if (this.getPreferences().has('decimalMark')) {
            this.decimalMark = this.getPreferences().get('decimalMark');
        } else if (this.getConfig().has('decimalMark')) {
            this.decimalMark = this.getConfig().get('decimalMark');
        }

        if (!this.decimalMark) {
            this.decimalMark = '.';
        }

		logger.debug(`setup(): this.decimalMark → ${this.decimalMark}`);
        if (this.decimalMark === this.thousandSeparator) {
            this.thousandSeparator = '';
        }

		logger.debug(`setup(): this.thousandSeparator → ${this.thousandSeparator}`);
        this.decimalPlaces = this.params.decimalPlaces ?? null;
		logger.debug(`setup(): this.decimalPlaces → ${this.decimalPlaces}`);
		logger.debug('<<< Exiting setup()');
    }

    protected setupAutoNumericOptions() {
		logger.debug('>>> Entering setupAutoNumericOptions()');
        // noinspection JSValidateTypes
        this.autoNumericOptions = {
            digitGroupSeparator: this.thousandSeparator || '',
            decimalCharacter: this.decimalMark,
            modifyValueOnWheel: false,
            selectOnFocus: false,
            decimalPlaces: this.decimalPlaces ?? undefined,
            decimalPlacesRawValue: this.decimalPlacesRawValue,
            allowDecimalPadding: true,
            showWarnings: false,
            // @ts-ignore
            formulaMode: true,
        };

		logger.debug(`setupAutoNumericOptions(): this.autoNumericOptions → ${this.autoNumericOptions}`);
        if (this.decimalPlaces === null) {
            this.autoNumericOptions.decimalPlaces = this.decimalPlacesRawValue;
            this.autoNumericOptions.decimalPlacesRawValue = this.decimalPlacesRawValue;
            this.autoNumericOptions.allowDecimalPadding = false;
			logger.debug('<<< Exiting setupAutoNumericOptions()');
        }
    }

    protected getValueForDisplay(): string | null {
		logger.debug('>>> Entering getValueForDisplay()');
        const value = isNaN(this.model.get(this.name)) ? null : this.model.get(this.name);
		logger.debug(`getValueForDisplay(): value → ${value}`);

		logger.debug('<<< Exiting getValueForDisplay()');
        return this.formatNumber(value);
    }

    protected formatNumber(value: string | null): string | null {
        if (this.disableFormatting) {
			logger.debug(`>>> Entering formatNumber(value=${value})`);
		logger.debug(`<<< Exiting formatNumber(value=${value})`);
            return value?.toString() ?? null;
        }

        return this.formatNumberDetail(value);
    }

    protected formatNumberDetail(value: string | null): string {
        if (value === null) {
			logger.debug(`>>> Entering formatNumberDetail(value=${value})`);
			logger.debug(`<<< Exiting formatNumberDetail(value=${value})`);
            return '';
        }

        const decimalPlaces = this.decimalPlaces;

        const parts = value.toString().split('.');
		logger.debug(`formatNumberDetail(value=${value}): parts → ${parts}`);

        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, this.thousandSeparator);

        if (decimalPlaces === 0) {
            return parts[0];
        }

        if (decimalPlaces) {
            let decimalPartLength = 0;
			logger.debug(`formatNumberDetail(value=${value}): decimalPartLength → ${decimalPartLength}`);

            if (parts.length > 1) {
                parts[1] = parts[1].replace(/0+$/, '');

                decimalPartLength = parts[1].length;
            } else {
                parts[1] = '';
            }

            if (decimalPlaces && decimalPartLength < decimalPlaces) {
                const limit = decimalPlaces - decimalPartLength;

                for (let i = 0; i < limit; i++) {
                    parts[1] += '0';
                }
            }
        }

        return parts.join(this.decimalMark);
    }

    protected parse(input: string | null): string | null {
        let value = (input !== '') ? input : null;
		logger.debug(`parse(input=${input}): value → ${value}`);

        if (value === null) {
			logger.debug(`>>> Entering parse(input=${input})`);
			logger.debug(`<<< Exiting parse(input=${input})`);
            return null;
        }

        value = value
            .split(this.thousandSeparator)
            .join('')
            .split(this.decimalMark)
            .join('.');

        return value;
    }

    fetch(): Record<string, any> {
		logger.debug('>>> Entering fetch()');
		const _start = Date.now();
        const rawValue = this.mainInputElement?.value ?? null;

		logger.info(`fetch(): API call took ${Date.now() - _start} ms`);
        const value = this.parse(rawValue);
		logger.debug(`fetch(): value → ${value}`);

		logger.debug('<<< Exiting fetch()');
        return {[this.name]: value};
    }

    // noinspection JSUnusedGlobalSymbols
    validateRange() {
		logger.debug('>>> Entering validateRange()');
        const value = this.model.get(this.name);

		logger.debug(`validateRange(): value → ${value}`);
        if (value === null) {
            return false;
        }

        const minValue = this.params.min;
        const maxValue = this.params.max;

        if (minValue != null && maxValue != null) {
            if (Number(value) < Number(minValue) || Number(value) > Number(maxValue)) {
                const msg = this.translate('fieldShouldBeBetween', 'messages')
                    .replace('{field}', this.getLabelText())
                    .replace('{min}', minValue.toString())
                    .replace('{max}', maxValue.toString());

                this.showValidationMessage(msg);

                return true;
            }

            return false;
        }

        if (minValue != null) {
            if (Number(value) < Number(minValue)) {
                const msg = this.translate('fieldShouldBeGreater', 'messages')
                    .replace('{field}', this.getLabelText())
                    .replace('{value}', minValue.toString());

                this.showValidationMessage(msg);

                return true;
            }
        } else if (maxValue != null) {
            if (Number(value) > Number(maxValue)) {
                const msg = this.translate('fieldShouldBeLess', 'messages')
                    .replace('{field}', this.getLabelText())
                    .replace('{value}', maxValue.toString());

				logger.debug(`validateRange(): msg → ${msg}`);
                this.showValidationMessage(msg);

                return true;
            }
        }

		logger.debug('<<< Exiting validateRange()');
        return false;
    }
}

export default DecimalFieldView;
