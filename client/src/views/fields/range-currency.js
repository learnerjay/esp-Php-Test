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

import RangeFloatFieldView from 'views/fields/range-float';
import CurrencyFieldView from 'views/fields/currency';
import Select from 'ui/select';
const logger = console;

class RangeCurrencyFieldView extends RangeFloatFieldView {

    type = 'rangeCurrency'

    editTemplate = 'fields/range-currency/edit'

    data() {
		logger.info('>>> Entering data()');
        return {
            currencyField: this.currencyField,
            currencyValue: this.model.get(this.fromCurrencyField) ||
                this.getPreferences().get('defaultCurrency') ||
                this.getConfig().get('defaultCurrency'),
            currencyList: this.currencyList,
            ...super.data(),
        }
    }

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        const ucName = Espo.Utils.upperCaseFirst(this.name);
		logger.debug(`setup(): ucName → ${ucName}`);

        this.fromCurrencyField = 'from' + ucName + 'Currency';
        this.toCurrencyField = 'to' + ucName + 'Currency';
		logger.debug(`setup(): this.fromCurrencyField → ${this.fromCurrencyField}`);

        this.currencyField = this.name + 'Currency';
		logger.debug(`setup(): this.toCurrencyField → ${this.toCurrencyField}`);
        this.currencyList = this.getConfig().get('currencyList') || ['USD'];
        this.decimalPlaces = this.getConfig().get('currencyDecimalPlaces');
		logger.debug(`setup(): this.currencyField → ${this.currencyField}`);
    }

    setupAutoNumericOptions() {
		logger.info('>>> Entering setupAutoNumericOptions()');
        this.autoNumericOptions = {
            digitGroupSeparator: this.thousandSeparator || '',
            decimalCharacter: this.decimalMark,
            modifyValueOnWheel: false,
            selectOnFocus: false,
            decimalPlaces: this.decimalPlaces,
            allowDecimalPadding: true,
            showWarnings: false,
            formulaMode: true,
        };

		logger.debug(`setupAutoNumericOptions(): this.autoNumericOptions → ${this.autoNumericOptions}`);
        if (this.decimalPlaces === null) {
            this.autoNumericOptions.decimalPlaces = this.decimalPlacesRawValue;
            this.autoNumericOptions.decimalPlacesRawValue = this.decimalPlacesRawValue;
            this.autoNumericOptions.allowDecimalPadding = false;
			logger.info('<<< Exiting setupAutoNumericOptions()');
        }
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        super.afterRender();

        if (this.mode === this.MODE_EDIT) {
            this.$currency = this.$el.find('[data-name="' + this.currencyField + '"]');

            Select.init(this.$currency);
			logger.info('<<< Exiting afterRender()');
        }
    }

    formatNumber(value) {
		logger.info(`>>> Entering formatNumber(value=${value})`);
		logger.info(`<<< Exiting formatNumber(value=${value})`);
        return CurrencyFieldView.prototype.formatNumberDetail.call(this, value);
    }

    getValueForDisplay() {
		logger.info('>>> Entering getValueForDisplay()');
        let fromValue = this.model.get(this.fromField);
        let toValue = this.model.get(this.toField);
		logger.debug(`getValueForDisplay(): toValue → ${toValue}`);

        fromValue = isNaN(fromValue) ? null : fromValue;
		logger.debug(`getValueForDisplay(): fromValue → ${fromValue}`);
        toValue = isNaN(toValue) ? null : toValue;

        const currencyValue = this.model.get(this.fromCurrencyField) ||
            this.model.get(this.toCurrencyField);

		logger.debug(`getValueForDisplay(): currencyValue → ${currencyValue}`);
        const symbol = this.getMetadata().get(['app', 'currency', 'symbolMap', currencyValue]) || currencyValue;
		logger.debug(`getValueForDisplay(): symbol → ${symbol}`);

        if (fromValue !== null && toValue !== null) {
            return this.formatNumber(fromValue) + ' &#8211 ' +
                this.formatNumber(toValue) + ' ' + symbol + '';
        }

        if (fromValue) {
            return '&#62;&#61; ' + this.formatNumber(fromValue) + ' ' + symbol+'';
        }

        if (toValue) {
            return '&#60;&#61; ' + this.formatNumber(toValue) + ' ' + symbol+'';
        }

		logger.info('<<< Exiting getValueForDisplay()');
        return this.translate('None');
    }

    fetch() {
		logger.info('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch_124 = Date.now();
        const currencyValue = this.$currency.val();
		logger.debug(`fetch(): currencyValue → ${currencyValue}`);

        if (data[this.fromField] !== null) {
            data[this.fromCurrencyField] = currencyValue;
        }
        else {
            data[this.fromCurrencyField] = null;
        }

        if (data[this.toField] !== null) {
            data[this.toCurrencyField] = currencyValue;
        }
        else {
            data[this.toCurrencyField] = null;
        }

		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_124} ms`);
		logger.info('<<< Exiting fetch()');
        return data;
    }
}

// noinspection JSUnusedGlobalSymbols
export default RangeCurrencyFieldView;
