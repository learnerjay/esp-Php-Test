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

/** @module views/fields/int */

import BaseFieldView, {BaseOptions, BaseParams, BaseViewSchema, FieldValidator} from 'views/fields/base';
import AutoNumeric from 'autonumeric';
const logger = console;

/**
 * Parameters.
 */
export interface IntParams extends BaseParams {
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
}

/**
 * Options.
 */
export interface IntOptions extends BaseOptions {}

/**
 * An integer field.
 */
class IntFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends IntOptions = IntOptions,
    P extends Record<string, any> | IntParams = IntParams,
    ValueType extends number | string = number,
> extends BaseFieldView<S, O, P> {

    readonly type: string = 'int'

    protected listTemplate = 'fields/int/list'
    protected detailTemplate = 'fields/int/detail'
    protected editTemplate = 'fields/int/edit'
    protected searchTemplate = 'fields/int/search'

    protected validations: (FieldValidator | string)[] = [
        'required',
        'int',
        'range',
    ]

    protected thousandSeparator = ','

    protected searchTypeList = [
        'isNotEmpty',
        'isEmpty',
        'equals',
        'notEquals',
        'greaterThan',
        'lessThan',
        'greaterThanOrEquals',
        'lessThanOrEquals',
        'between',
    ]

    protected autoNumericOptions: import('autonumeric').Options

    protected autoNumericInstance: AutoNumeric | null = null

    protected disableFormatting: boolean = false

    protected setup() {
		logger.info('>>> Entering setup()');
        if (this.getPreferences().has('thousandSeparator')) {
            this.thousandSeparator = this.getPreferences().get('thousandSeparator');
        } else if (this.getConfig().has('thousandSeparator')) {
            this.thousandSeparator = this.getConfig().get('thousandSeparator');
        }

        if (this.params.disableFormatting) {
            this.disableFormatting = true;
			logger.debug(`setup(): this.disableFormatting → ${this.disableFormatting}`);
        }
    }

    protected setupFinal() {
		logger.info('>>> Entering setupFinal()');
        super.setupFinal();

        this.setupAutoNumericOptions();
		logger.info('<<< Exiting setupFinal()');
    }

    protected setupAutoNumericOptions() {
		logger.info('>>> Entering setupAutoNumericOptions()');
        const separator = (!this.disableFormatting ? this.thousandSeparator : null) || '';
        let decimalCharacter = '.';
		logger.debug(`setupAutoNumericOptions(): separator → ${separator}`);
		logger.debug(`setupAutoNumericOptions(): decimalCharacter → ${decimalCharacter}`);

        if (separator === '.') {
            decimalCharacter = ',';
        }

        this.autoNumericOptions = {
            digitGroupSeparator: separator,
            decimalCharacter: decimalCharacter,
            modifyValueOnWheel: false,
            decimalPlaces: 0,
            selectOnFocus: false,
            // @ts-ignore
            formulaMode: true,
        };

		logger.debug(`setupAutoNumericOptions(): this.autoNumericOptions → ${this.autoNumericOptions}`);
        if (this.params.max != null && this.params.max > Math.pow(10, 6)) {
            this.autoNumericOptions.maximumValue = this.params.max.toString();
        }

        if (this.params.min != null && this.params.min < - Math.pow(10, 6)) {
            this.autoNumericOptions.minimumValue = this.params.min.toString();
			logger.info('<<< Exiting setupAutoNumericOptions()');
        }
    }

    protected afterRender() {
		logger.info('>>> Entering afterRender()');
        super.afterRender();

        if (this.mode === this.MODE_EDIT) {
            if (this.autoNumericOptions) {
                const element = this.$element?.get(0) as HTMLInputElement;
				logger.debug(`afterRender(): element → ${element}`);

                this.autoNumericInstance = new AutoNumeric(element, null, this.autoNumericOptions);
            }
        }

        if (this.mode === this.MODE_SEARCH) {
            const $searchType = this.$el.find('select.search-type');

            this.handleSearchType($searchType.val());

            this.$el.find('select.search-type').on('change', () => {
                this.trigger('change');
            });

            this.$element?.on('input', () => {
                this.trigger('change');
            });

            const $inputAdditional = this.$el.find('input.additional');

            $inputAdditional.on('input', () => {
                this.trigger('change');
            });

            if (this.autoNumericOptions) {
                const element1 = this.$element?.get(0) as HTMLInputElement;
				logger.debug(`afterRender(): element1 → ${element1}`);
                const element2 = $inputAdditional.get(0) as HTMLInputElement;
				logger.debug(`afterRender(): element2 → ${element2}`);

                new AutoNumeric(element1, null, this.autoNumericOptions);
                new AutoNumeric(element2, null, this.autoNumericOptions);
				logger.info('<<< Exiting afterRender()');
            }
        }
    }

    protected data() {
		logger.info('>>> Entering data()');
        const data = super.data();

        if (this.model.get(this.name) !== null && typeof this.model.get(this.name) !== 'undefined') {
            data.isNotEmpty = true;
        }

        data.valueIsSet = this.model.has(this.name);

        if (this.isSearchMode()) {
            data.value = this.searchParams?.value;

            if (this.getSearchType() === 'between') {
                data.value = this.getSearchParamsData().value1 ?? this.searchParams?.value1;
                data.value2 = this.getSearchParamsData().value2 ?? this.searchParams?.value2;
            }
        }

        if (this.isEditMode()) {
            data.value = this.model.get(this.name);
        }

        // noinspection JSValidateTypes
		logger.info('<<< Exiting data()');
        return data;
    }

    protected getValueForDisplay(): string | null {
		logger.info('>>> Entering getValueForDisplay()');
        const value = isNaN(this.model.get(this.name)) ? null : this.model.get(this.name);

		logger.debug(`getValueForDisplay(): value → ${value}`);
		logger.info('<<< Exiting getValueForDisplay()');
        return this.formatNumber(value);
    }

    protected formatNumber(value: ValueType | null): string | null {
		logger.info(`>>> Entering formatNumber(value=${value})`);
        if (this.disableFormatting) {
            return value?.toString() ?? null;
        }

		logger.info(`<<< Exiting formatNumber(value=${value})`);
        return this.formatNumberDetail(value);
    }

    protected formatNumberDetail(value: ValueType | null): string {
		logger.info(`>>> Entering formatNumberDetail(value=${value})`);
        if (value === null) {
            return '';
        }

        let stringValue = value.toString();

        stringValue = stringValue.replace(/\B(?=(\d{3})+(?!\d))/g, this.thousandSeparator);

		logger.debug(`formatNumberDetail(value=${value}): stringValue → ${stringValue}`);
		logger.info(`<<< Exiting formatNumberDetail(value=${value})`);
        return stringValue;
    }

    protected setupSearch() {
		logger.info('>>> Entering setupSearch()');
        this.addHandler('change', 'select.search-type', (_e, target) => {
            this.handleSearchType((target as HTMLSelectElement).value);
        });
		logger.info('<<< Exiting setupSearch()');
    }

    protected handleSearchType(type: string) {
		logger.info(`>>> Entering handleSearchType(type=${type})`);
        const $additionalInput = this.$el.find('input.additional');

        const $input = this.$el.find('input[data-name="' + this.name + '"]');

        if (type === 'between') {
            $additionalInput.removeClass('hidden');
            $input.removeClass('hidden');
        } else if (~['isEmpty', 'isNotEmpty'].indexOf(type)) {
            $additionalInput.addClass('hidden');
            $input.addClass('hidden');
        } else {
            $additionalInput.addClass('hidden');
            $input.removeClass('hidden');
			logger.info(`<<< Exiting handleSearchType(type=${type})`);
        }
    }

    protected getMaxValue(): number | null {
		logger.info('>>> Entering getMaxValue()');
        let maxValue = this.model.getFieldParam(this.name, 'max') ?? null;

        if (!maxValue && maxValue !== 0) {
            maxValue = null;
        }

        if ('max' in this.params) {
            maxValue = this.params.max;
        }

		logger.debug(`getMaxValue(): maxValue → ${maxValue}`);
		logger.info('<<< Exiting getMaxValue()');
        return maxValue;
    }

    protected getMinValue(): number | null {
		logger.info('>>> Entering getMinValue()');
        if ('min' in this.params) {
            return this.params.min ?? null;
        }

		logger.info('<<< Exiting getMinValue()');
        return this.model.getFieldParam(this.name, 'min') ?? null;
    }

    // noinspection JSUnusedGlobalSymbols
    validateInt(): boolean {
		logger.info('>>> Entering validateInt()');
        const value = this.model.get(this.name);

		logger.debug(`validateInt(): value → ${value}`);
        if (isNaN(value)) {
            const msg = this.translate('fieldShouldBeInt', 'messages').replace('{field}', this.getLabelText());
			logger.debug(`validateInt(): msg → ${msg}`);

            this.showValidationMessage(msg);

            return true;
        }

		logger.info('<<< Exiting validateInt()');
        return false;
    }

    // noinspection JSUnusedGlobalSymbols
    validateRange() {
		logger.info('>>> Entering validateRange()');
        const value = this.model.get(this.name);

		logger.debug(`validateRange(): value → ${value}`);
        if (value === null) {
            return false;
        }

        const minValue = this.getMinValue();
		logger.debug(`validateRange(): minValue → ${minValue}`);
        const maxValue = this.getMaxValue();
		logger.debug(`validateRange(): maxValue → ${maxValue}`);

        if (minValue !== null && maxValue !== null) {
            if (value < minValue || value > maxValue ) {
                const msg = this.translate('fieldShouldBeBetween', 'messages')
                    .replace('{field}', this.getLabelText())
                    .replace('{min}', minValue.toString())
                    .replace('{max}', maxValue.toString());

                this.showValidationMessage(msg);

                return true;
            }
        } else {
            if (minValue !== null) {
                if (value < minValue) {
                    const msg = this.translate('fieldShouldBeGreater', 'messages')
                        .replace('{field}', this.getLabelText())
                        .replace('{value}', minValue.toString());

                    this.showValidationMessage(msg);

                    return true;
                }
            } else if (maxValue !== null) {
                if (value > maxValue) {
                    const msg = this.translate('fieldShouldBeLess', 'messages')
                        .replace('{field}', this.getLabelText())
                        .replace('{value}', maxValue.toString());
                    this.showValidationMessage(msg);
					logger.debug(`validateRange(): msg → ${msg}`);

                    return true;
                }
            }
        }

		logger.info('<<< Exiting validateRange()');
        return false;
    }

    validateRequired() {
		logger.info('>>> Entering validateRequired()');
        if (this.isRequired()) {
            const value = this.model.get(this.name);
			logger.debug(`validateRequired(): value → ${value}`);

            if (value === null || value === false) {
                const msg = this.translate('fieldIsRequired', 'messages')
                    .replace('{field}', this.getLabelText());

				logger.debug(`validateRequired(): msg → ${msg}`);
                this.showValidationMessage(msg);

                return true;
            }
        }

		logger.info('<<< Exiting validateRequired()');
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
            .join('');

        if (value.indexOf('.') !== -1 || value.indexOf(',') !== -1) {
            return NaN;
        }

		logger.info(`<<< Exiting parse(input=${input})`);
        return parseInt(value);
    }

    fetch(): Record<string, unknown> {
		logger.info('>>> Entering fetch()');
		const _start_fetch_384 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_384} ms`);
        const valueString = (this.$element?.val() ?? '') as string;

        const value = this.parse(valueString);
		logger.debug(`fetch(): valueString → ${valueString}`);
		logger.debug(`fetch(): value → ${value}`);

        const data = {} as any;

        data[this.name] = value;

		logger.info('<<< Exiting fetch()');
        return data;
    }

    fetchSearch(): Record<string, any> | null {
		logger.info('>>> Entering fetchSearch()');
        const value = this.parse((this.$element?.val() ?? '') as string);

		logger.debug(`fetchSearch(): value → ${value}`);
        const type = this.fetchSearchType();
		logger.debug(`fetchSearch(): type → ${type}`);

        let data: any;

        if (typeof value === 'number' && isNaN(value)) {
            return null;
        }

        if (type === 'between') {
            const valueTo = this.parse(this.$el.find('input.additional').val());
			logger.debug(`fetchSearch(): valueTo → ${valueTo}`);

            if (typeof valueTo === 'number' && isNaN(valueTo)) {
                return null;
            }

            data = {
                type: type,
                value: [value, valueTo],
                data: {
                    value1: value,
                    value2: valueTo
                }
            };
        } else if (type === 'isEmpty') {
            data = {
                type: 'isNull',
                typeFront: 'isEmpty'
            };
        } else if (type === 'isNotEmpty') {
            data = {
                type: 'isNotNull',
                typeFront: 'isNotEmpty'
            };
        } else {
            data = {
                type: type,
                value: value,
                data: {
                    value1: value
                }
            };
        }

		logger.info('<<< Exiting fetchSearch()');
        return data;
    }

    protected getSearchType(): string | null {
		logger.info('>>> Entering getSearchType()');
		logger.info('<<< Exiting getSearchType()');
        return this.searchParams?.typeFront ?? this.searchParams?.type ?? null;
    }
}

export default IntFieldView;
