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

/** @module views/fields/float */

import IntFieldView from 'views/fields/int';
const logger = console;
import {BaseOptions, BaseParams, BaseViewSchema, FieldValidator} from 'views/fields/base';

/**
 * Parameters.
 */
export interface FloatParams extends BaseParams {
    /**
     * A min value.
     */
    min?: number;
    /**
     * A max value.
     */
    max?: number;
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

/**
 * Options.
 */
export interface FloatOptions extends BaseOptions {}

/**
 * A float field.
 */
class FloatFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends FloatOptions = FloatOptions,
    P extends FloatParams = FloatParams,
> extends IntFieldView<S, O, P> {

    readonly type: string = 'float'

    protected editTemplate = 'fields/float/edit'

    decimalMark = '.'
    decimalPlacesRawValue = 10

    protected validations: (FieldValidator | string)[] = ['required', 'float', 'range']

    protected setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        if (this.getPreferences().has('decimalMark')) {
            this.decimalMark = this.getPreferences().get('decimalMark');
        }
        else if (this.getConfig().has('decimalMark')) {
            this.decimalMark = this.getConfig().get('decimalMark');
        }

        if (!this.decimalMark) {
            this.decimalMark = '.';
        }

		logger.debug(`setup(): this.decimalMark → ${this.decimalMark}`);
        if (this.decimalMark === this.thousandSeparator) {
            this.thousandSeparator = '';
			logger.debug(`setup(): this.thousandSeparator → ${this.thousandSeparator}`);
        }
    }

    protected setupAutoNumericOptions() {
		logger.info('>>> Entering setupAutoNumericOptions()');
        this.autoNumericOptions = {
            digitGroupSeparator: this.thousandSeparator || '',
            decimalCharacter: this.decimalMark,
            modifyValueOnWheel: false,
            selectOnFocus: false,
            decimalPlaces: this.decimalPlacesRawValue,
            decimalPlacesRawValue: this.decimalPlacesRawValue,
            allowDecimalPadding: false,
            showWarnings: false,
            // @ts-ignore
            formulaMode: true,
        };
		logger.debug(`setupAutoNumericOptions(): this.autoNumericOptions → ${this.autoNumericOptions}`);
    }

    protected getValueForDisplay(): string | null  {
		logger.info('>>> Entering getValueForDisplay()');
        const value = isNaN(this.model.get(this.name)) ? null : this.model.get(this.name);

		logger.debug(`getValueForDisplay(): value → ${value}`);
		logger.info('<<< Exiting getValueForDisplay()');
        return this.formatNumber(value);
    }

    protected formatNumberDetail(value: number | null): string {
		logger.info(`>>> Entering formatNumberDetail(value=${value})`);
        if (value === null) {
            return '';
        }

        const decimalPlaces = this.params.decimalPlaces;

        if (decimalPlaces === 0) {
            value = Math.round(value);
        } else if (decimalPlaces) {
            value = Math.round(value * Math.pow(10, decimalPlaces)) / (Math.pow(10, decimalPlaces));
        }

		logger.debug(`formatNumberDetail(value=${value}): value → ${value}`);
        const parts = value.toString().split(".");
		logger.debug(`formatNumberDetail(value=${value}): parts → ${parts}`);

        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, this.thousandSeparator);

        if (decimalPlaces === 0) {
            return parts[0];
        }

        if (decimalPlaces) {
            let decimalPartLength = 0;
			logger.debug(`formatNumberDetail(value=${value}): decimalPartLength → ${decimalPartLength}`);

            if (parts.length > 1) {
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

		logger.info(`<<< Exiting formatNumberDetail(value=${value})`);
        return parts.join(this.decimalMark);
    }

    validateFloat() {
		logger.info('>>> Entering validateFloat()');
        const value = this.model.get(this.name);

		logger.debug(`validateFloat(): value → ${value}`);
        if (isNaN(value)) {
            const msg = this.translate('fieldShouldBeFloat', 'messages')
                .replace('{field}', this.getLabelText());

			logger.debug(`validateFloat(): msg → ${msg}`);
            this.showValidationMessage(msg);

            return true;
        }

		logger.info('<<< Exiting validateFloat()');
        return false;
    }

    protected parse(input: string): number | string | null {
		logger.info(`>>> Entering parse(input=${input})`);
        let value = (input !== '') ? input : null;

		logger.debug(`parse(input=${input}): value → ${value}`);
        if (value === null) {
            return null;
        }

        value = value
            .split(this.thousandSeparator)
            .join('')
            .split(this.decimalMark)
            .join('.');

		logger.info(`<<< Exiting parse(input=${input})`);
        return parseFloat(value);
    }

    fetch(): Record<string, unknown> {
		logger.info('>>> Entering fetch()');
		const _start_fetch_196 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_196} ms`);
        const valueString = (this.$element?.val() ?? '') as string;

        const value = this.parse(valueString);
		logger.debug(`fetch(): valueString → ${valueString}`);
		logger.debug(`fetch(): value → ${value}`);

		logger.info('<<< Exiting fetch()');
        return {[this.name]: value};
    }
}

export default FloatFieldView;
