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
		logger.debug('>>> Entering data()');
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
		logger.debug('>>> Entering setup()');
        super.setup();

        const ucName = Espo.Utils.upperCaseFirst(this.name);
		logger.debug(`setup(): ucName → ${ucName}`);

        this.fromCurrencyField = 'from' + ucName + 'Currency';
        this.toCurrencyField = 'to' + ucName + 'Currency';

        this.currencyField = this.name + 'Currency';
		logger.debug(`setup(): this.fromCurrencyField → ${this.fromCurrencyField}`);
        this.currencyList = this.getConfig().get('currencyList') || ['USD'];
        this.decimalPlaces = this.getConfig().get('currencyDecimalPlaces');
		logger.debug('<<< Exiting setup()');
    }

    setupAutoNumericOptions() {
		logger.debug('>>> Entering setupAutoNumericOptions()');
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

        if (this.decimalPlaces === null) {
			logger.debug(`setupAutoNumericOptions(): this.autoNumericOptions → ${this.autoNumericOptions}`);
            this.autoNumericOptions.decimalPlaces = this.decimalPlacesRawValue;
            this.autoNumericOptions.decimalPlacesRawValue = this.decimalPlacesRawValue;
            this.autoNumericOptions.allowDecimalPadding = false;
			logger.debug('<<< Exiting setupAutoNumericOptions()');
        }
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.mode === this.MODE_EDIT) {
            this.$currency = this.$el.find('[data-name="' + this.currencyField + '"]');

            Select.init(this.$currency);
			logger.debug('<<< Exiting afterRender()');
        }
    }

    formatNumber(value) {
		logger.debug(`>>> Entering formatNumber(value=${value})`);
		logger.debug(`<<< Exiting formatNumber(value=${value})`);
        return CurrencyFieldView.prototype.formatNumberDetail.call(this, value);
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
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
		logger.debug('<<< Exiting getValueForDisplay()');
            return '&#60;&#61; ' + this.formatNumber(toValue) + ' ' + symbol+'';
        }

        return this.translate('None');
    }

    fetch() {
		logger.debug('>>> Entering fetch()'); const _start = Date.now();
        const data = super.fetch();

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

		logger.info(`fetch(): API call took ${Date.now() - _start} ms`);
		logger.debug('<<< Exiting fetch()');
        return data;
    }
}

// noinspection JSUnusedGlobalSymbols
export default RangeCurrencyFieldView;
