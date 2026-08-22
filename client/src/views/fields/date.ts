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

/** @module views/fields/date */

import BaseFieldView, {
    BaseOptions as BaseOptions,
    BaseParams as BaseParams,
    BaseViewSchema,
    FieldValidator,
} from 'views/fields/base';
import moment from 'moment';
import Datepicker from 'ui/datepicker';
import JQuery from 'jquery'
const logger = console;

const $ = JQuery;

export interface DateParams extends BaseParams {
    /**
     * Required.
     */
    required?: boolean;
    /**
     * Use numeric format.
     */
    useNumericFormat?: boolean;
    /**
     * Validate to be after another date field.
     */
    after?: string;
    /**
     * Validate to be before another date field.
     */
    before?: string;
    /**
     * Allow an equal date for 'after' validation.
     */
    afterOrEqual?: boolean;
}

export interface DateOptions extends BaseOptions {
    /**
     * A label text of other field. Used in before/after validations.
     */
    otherFieldLabelText?: string;
}

/**
 * A date field.
 */
class DateFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends DateOptions = DateOptions,
    P extends DateParams = DateParams,
> extends BaseFieldView<S, O, P> {

    readonly type: string = 'date'

    protected listTemplate = 'fields/date/list'
    protected listLinkTemplate = 'fields/date/list-link'
    protected detailTemplate = 'fields/date/detail'
    protected editTemplate = 'fields/date/edit'
    protected searchTemplate = 'fields/date/search'

    protected validations: (FieldValidator | string)[] = [
        'required',
        'date',
        'after',
        'before',
    ]

    protected searchTypeList = [
        'lastSevenDays',
        'ever',
        'isEmpty',
        'currentMonth',
        'lastMonth',
        'nextMonth',
        'currentQuarter',
        'lastQuarter',
        'currentYear',
        'lastYear',
        'today',
        'past',
        'future',
        'lastXDays',
        'nextXDays',
        'olderThanXDays',
        'afterXDays',
        'on',
        'after',
        'before',
        'between',
    ]

    protected searchWithPrimaryTypeList: string[] = [
        'on',
        'notOn',
        'after',
        'before',
    ]

    protected searchWithRangeTypeList: string[] = [
        'between',
    ]

    protected searchWithAdditionalNumberTypeList: string[] = [
        'lastXDays',
        'nextXDays',
        'olderThanXDays',
        'afterXDays',
    ]

    /**
     * @inheritDoc
     */
    initialSearchIsNotIdle: boolean = true

    private datepicker: Datepicker | null = null

    protected useNumericFormat: boolean

    protected setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        if (this.getConfig().get('fiscalYearShift')) {
            this.searchTypeList = Espo.Utils.clone(this.searchTypeList);

            if (this.getConfig().get('fiscalYearShift') % 3 !== 0) {
                this.searchTypeList.push('currentFiscalQuarter');
                this.searchTypeList.push('lastFiscalQuarter');
            }

            this.searchTypeList.push('currentFiscalYear');
            this.searchTypeList.push('lastFiscalYear');
        }

        if (this.params.after) {
            this.listenTo(this.model, `change:${this.params.after}`, async () => {
                if (!this.isEditMode()) {
                    return;
                }

                await this.whenRendered();

                // Timeout prevents the picker popping one when the duration field adjusts the date end.
                setTimeout(() => {
                    this.onAfterChange();

                    this.datepicker?.setStartDate(this.getStartDateForDatePicker());
                }, 100);
            });
        }

        this.useNumericFormat = this.getConfig().get('readableDateFormatDisabled') || this.params.useNumericFormat;
		logger.debug('<<< Exiting setup()');
    }

    protected data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.dateValue = this.getDateStringValue();

        data.isNone = data.dateValue === null;

        if (data.dateValue === -1) {
            data.dateValue = null;
			logger.debug(`data(): data.dateValue → ${data.dateValue}`);
            data.isLoading = true;
			logger.debug(`data(): data.isLoading → ${data.isLoading}`);
        }

        if (this.isSearchMode()) {
            const value = this.getSearchParamsData().value || this.searchParams?.dateValue;
			logger.debug(`data(): value → ${value}`);
            const valueTo = this.getSearchParamsData().valueTo || this.searchParams?.dateValueTo;
			logger.debug(`data(): valueTo → ${valueTo}`);

            data.dateValue = this.getDateTime().toDisplayDate(value);
            data.dateValueTo = this.getDateTime().toDisplayDate(valueTo);

            if (this.searchWithAdditionalNumberTypeList.includes(this.getSearchType() ?? '')) {
                data.number = this.searchParams?.value;
				logger.debug(`data(): data.number → ${data.number}`);
            }
        }

        if (this.isListMode()) {
            data.titleDateValue = data.dateValue;
			logger.debug(`data(): data.titleDateValue → ${data.titleDateValue}`);
        }

        if (this.useNumericFormat) {
            data.useNumericFormat = true;
			logger.debug(`data(): data.useNumericFormat → ${data.useNumericFormat}`);
        }

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting data()');
        return data;
    }

    setupSearch() {
		logger.debug('>>> Entering setupSearch()');
        this.addHandler('change', 'select.search-type', (_e, target) => {
            this.handleSearchType((target as HTMLSelectElement).value);

            this.trigger('change');
        });

        this.addHandler('change', 'input.number', () => this.trigger('change'));
		logger.debug('<<< Exiting setupSearch()');
    }

    protected stringifyDateValue(value: any): string | null {
        if (!value) {
			logger.debug(`>>> Entering stringifyDateValue(value=${value})`);
            if (
                this.mode === this.MODE_EDIT ||
                this.mode === this.MODE_SEARCH ||
                this.mode === this.MODE_LIST ||
                this.mode === this.MODE_LIST_LINK
            ) {
                return '';
            }

			logger.debug(`<<< Exiting stringifyDateValue(value=${value})`);
            return null;
        }

        if (
            this.mode === this.MODE_LIST ||
            this.mode === this.MODE_DETAIL ||
            this.mode === this.MODE_LIST_LINK
        ) {
            return this.convertDateValueForDetail(value);
        }

        return this.getDateTime().toDisplayDate(value);
    }

    protected convertDateValueForDetail(value: any): string | null {
        if (this.useNumericFormat) {
			logger.debug(`>>> Entering convertDateValueForDetail(value=${value})`);
			logger.debug(`<<< Exiting convertDateValueForDetail(value=${value})`);
            return this.getDateTime().toDisplayDate(value);
        }

        const timezone = this.getDateTime().getTimeZone();
		logger.debug(`convertDateValueForDetail(value=${value}): timezone → ${timezone}`);
        const internalDateTimeFormat = this.getDateTime().internalDateTimeFormat;
		logger.debug(`convertDateValueForDetail(value=${value}): internalDateTimeFormat → ${internalDateTimeFormat}`);
        const readableFormat = this.getDateTime().getReadableDateFormat();
		logger.debug(`convertDateValueForDetail(value=${value}): readableFormat → ${readableFormat}`);
        const valueWithTime = value + ' 00:00:00';
		logger.debug(`convertDateValueForDetail(value=${value}): valueWithTime → ${valueWithTime}`);

        // @ts-ignore
        const today = moment.tz(timezone).startOf('day');
		logger.debug(`convertDateValueForDetail(value=${value}): today → ${today}`);
        // @ts-ignore
        let dateTime = moment.tz(valueWithTime, internalDateTimeFormat, timezone);
		logger.debug(`convertDateValueForDetail(value=${value}): dateTime → ${dateTime}`);

        const temp = today.clone();

        const ranges = {
            'today': [temp.unix(), temp.add(1, 'days').unix()],
            'tomorrow': [temp.unix(), temp.add(1, 'days').unix()],
            'yesterday': [temp.add(-3, 'days').unix(), temp.add(1, 'days').unix()],
        };

        if (dateTime.unix() >= ranges['today'][0] && dateTime.unix() < ranges['today'][1]) {
            return this.translate('Today');
        }

        if (dateTime.unix() >= ranges['tomorrow'][0] && dateTime.unix() < ranges['tomorrow'][1]) {
            return this.translate('Tomorrow');
        }

        if (dateTime.unix() >= ranges['yesterday'][0] && dateTime.unix() < ranges['yesterday'][1]) {
            return this.translate('Yesterday');
        }

        // Need to use UTC, otherwise there's a DST issue with old dates.
        dateTime = moment.utc(valueWithTime, internalDateTimeFormat);

        if (dateTime.format('YYYY') === today.format('YYYY')) {
            return dateTime.format(readableFormat);
        }

        return dateTime.format(readableFormat + ', YYYY');
    }

    protected getDateStringValue(): string | -1 | null {
        if (this.mode === this.MODE_DETAIL && !this.model.has(this.name)) {
			logger.debug('>>> Entering getDateStringValue()');
			logger.debug('<<< Exiting getDateStringValue()');
            return -1;
        }

        const value = this.model.get(this.name);

		logger.debug(`getDateStringValue(): value → ${value}`);
        return this.stringifyDateValue(value);
    }

    protected getStartDateForDatePicker(): string | undefined {
        if (!this.isEditMode() || !this.params.after) {
			logger.debug('>>> Entering getStartDateForDatePicker()');
			logger.debug('<<< Exiting getStartDateForDatePicker()');
            return undefined;
        }

        let date = this.model.attributes[this.params.after];
		logger.debug(`getStartDateForDatePicker(): date → ${date}`);

        if (date == null) {
            return undefined;
        }

        if (date.length > 10) {
            date = this.getDateTime().toDisplay(date);
            [date,] = date.split(' ');

            return date;
        }

        return this.getDateTime().toDisplayDate(date);
    }

    protected afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.isEditMode() || this.isSearchMode()) {
            this.mainInputElement = this.element?.querySelector(`[data-name="${this.name}"]`);

            this.$element = $(this.mainInputElement as any);

            const options = {
                format: this.getDateTime().dateFormat,
                weekStart: this.getDateTime().weekStart,
                startDate: this.getStartDateForDatePicker(),
                todayButton: this.getConfig().get('datepickerTodayButton') || false,
            };

            this.datepicker = null;

            if (this.mainInputElement instanceof HTMLInputElement) {
                this.datepicker = new Datepicker(this.mainInputElement, {
                    ...options,
                    onChange: () => this.trigger('change'),
                });
            }

            if (this.isSearchMode()) {
                const additionalGroup = this.element?.querySelector('.input-group.additional') as HTMLElement | null;
				logger.debug(`afterRender(): additionalGroup → ${additionalGroup}`);

                if (additionalGroup) {
                    new Datepicker(additionalGroup, options)

                    this.initDatePickerEventHandlers('input.filter-from');
                    this.initDatePickerEventHandlers('input.filter-to');
                }
            }

            const button = this.mainInputElement?.parentNode?.querySelector('button.date-picker-btn');
			logger.debug(`afterRender(): button → ${button}`);

            if (button instanceof HTMLElement) {
                button.addEventListener('click', () => this.datepicker?.show());
            }

            if (this.isSearchMode()) {
                const type = this.fetchSearchType();
				logger.debug(`afterRender(): type → ${type}`);

                this.handleSearchType(type);
				logger.debug('<<< Exiting afterRender()');
            }
        }
    }

    /**
     * @private
     * @param {string} selector
     */
    initDatePickerEventHandlers(selector: string) {
		logger.debug(`>>> Entering initDatePickerEventHandlers(selector=${selector})`);
        const input = this.element?.querySelector(selector);

		logger.debug(`initDatePickerEventHandlers(selector=${selector}): input → ${input}`);
        if (!(input instanceof HTMLInputElement)) {
            return;
        }

        $(input).on('change', (e: Record<string, any>) => {
            this.trigger('change');

            if (e.isTrigger) {
                if (document.activeElement !== input) {
                    input.focus({preventScroll: true});
                }
            }
        });
		logger.debug(`<<< Exiting initDatePickerEventHandlers(selector=${selector})`);
    }

    protected handleSearchType(type: string) {
		logger.debug(`>>> Entering handleSearchType(type=${type})`);
        const primary = this.element?.querySelector('div.primary');
        const additional = this.element?.querySelector('div.additional');
		logger.debug(`handleSearchType(type=${type}): primary → ${primary}`);
		logger.debug(`handleSearchType(type=${type}): additional → ${additional}`);
        const additionalNumber = this.element?.querySelector('div.additional-number');

		logger.debug(`handleSearchType(type=${type}): additionalNumber → ${additionalNumber}`);
        primary?.classList.add('hidden');
        additional?.classList.add('hidden');
        additionalNumber?.classList.add('hidden');

        if (this.searchWithPrimaryTypeList.includes(type)) {
            primary?.classList.remove('hidden');

            return;
        }

        if (this.searchWithAdditionalNumberTypeList.includes(type)) {
            additionalNumber?.classList.remove('hidden');

            return;
        }

        if (this.searchWithRangeTypeList.includes(type)) {
            additional?.classList.remove('hidden');
        }
		logger.debug(`<<< Exiting handleSearchType(type=${type})`);
    }

    protected parseDate(string: string): string | -1 {
		logger.debug(`>>> Entering parseDate(string=${string})`);
		logger.debug(`<<< Exiting parseDate(string=${string})`);
        return this.getDateTime().fromDisplayDate(string);
    }

    protected parse(string: string): string | -1 | null {
        if (!string) {
			logger.debug(`>>> Entering parse(string=${string})`);
		logger.debug(`<<< Exiting parse(string=${string})`);
            return null;
        }

        return this.parseDate(string);
    }

    fetch(): Record<string, any> {
		logger.debug('>>> Entering fetch()');
		const _start_fetch = Date.now();
		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        const data = {} as Record<string, any>;

        data[this.name] = this.parse(this.mainInputElement?.value ?? '');

		logger.debug('<<< Exiting fetch()');
        return data;
    }

    fetchSearch(): Record<string, any> | null  {
        const type = this.fetchSearchType();
		logger.debug(`fetchSearch(): type → ${type}`);

        if (this.searchWithRangeTypeList.includes(type)) {
			logger.debug('>>> Entering fetchSearch()');
            const inputFrom = this.element?.querySelector('input.filter-from');
            const inputTo = this.element?.querySelector('input.filter-to');
			logger.debug(`fetchSearch(): inputFrom → ${inputFrom}`);
			logger.debug(`fetchSearch(): inputTo → ${inputTo}`);

            const valueFrom = inputFrom instanceof HTMLInputElement ? this.parseDate(inputFrom.value) : undefined;
			logger.debug(`fetchSearch(): valueFrom → ${valueFrom}`);
            const valueTo = inputTo instanceof HTMLInputElement ? this.parseDate(inputTo.value) : undefined;
			logger.debug(`fetchSearch(): valueTo → ${valueTo}`);

            if (!valueFrom || !valueTo) {
                return null;
            }

            return {
                type: type,
                value: [valueFrom, valueTo],
                data: {
                    value: valueFrom,
                    valueTo: valueTo,
                },
            };
        }

        if (this.searchWithAdditionalNumberTypeList.includes(type)) {
            const input = this.element?.querySelector('input.number');

            const number = input instanceof HTMLInputElement ? input.value : undefined;

            return {
                type: type,
                value: number,
                date: true,
            };
        }

        if (this.searchWithPrimaryTypeList.includes(type)) {
            const input = this.element?.querySelector(`[data-name="${this.name}"]`);
			logger.debug(`fetchSearch(): input → ${input}`);

            const value = input instanceof HTMLInputElement ? this.parseDate(input.value) : undefined;
			logger.debug(`fetchSearch(): value → ${value}`);

            if (!value) {
                return null;
            }

            return {
                type: type,
                value: value,
                data: {
                    value: value,
                },
            };
        }

        if (type === 'isEmpty') {
            return {
                type: 'isNull',
                data: {
                    type: type,
                },
            };
        }

        return {
            type: type,
            date: true,
        };
    }

    protected getSearchType(): string | null {
		logger.debug('>>> Entering getSearchType()');
		logger.debug('<<< Exiting getSearchType()');
        return this.getSearchParamsData().type ?? this.searchParams?.typeFront ?? this.searchParams?.type ?? null;
    }

    validateRequired() {
		logger.debug('>>> Entering validateRequired()');
        if (!this.isRequired()) {
            return false;
        }

        if (this.model.get(this.name) === null) {
            const msg = this.translate('fieldIsRequired', 'messages')
                .replace('{field}', this.getLabelText());

			logger.debug(`validateRequired(): msg → ${msg}`);
            this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateRequired()');
            return true;
        }

        return false;
    }

    // noinspection JSUnusedGlobalSymbols
    validateDate() {
		logger.debug('>>> Entering validateDate()');
        if (this.model.get(this.name) === -1) {
            const msg = this.translate('fieldShouldBeDate', 'messages')
                .replace('{field}', this.getLabelText());

			logger.debug(`validateDate(): msg → ${msg}`);
            this.showValidationMessage(msg);

			logger.debug('<<< Exiting validateDate()');
            return true;
        }
    }

    // noinspection JSUnusedGlobalSymbols
    validateAfter() {
		logger.debug('>>> Entering validateAfter()');
        const field = this.params.after;

        if (!field) {
            return false;
        }

        const value = this.model.get(this.name);
		logger.debug(`validateAfter(): value → ${value}`);
        const otherValue = this.model.get(field);
		logger.debug(`validateAfter(): otherValue → ${otherValue}`);

        if (!(value && otherValue)) {
            return false;
        }

        const unix = moment(value).unix();
		logger.debug(`validateAfter(): unix → ${unix}`);
        const otherUnix = moment(otherValue).unix();
		logger.debug(`validateAfter(): otherUnix → ${otherUnix}`);

        if (this.params.afterOrEqual && unix === otherUnix) {
            return false;
        }

        if (unix <= otherUnix) {
            const otherFieldLabelText = this.options.otherFieldLabelText ||
                this.translate(field, 'fields', this.entityType);

            const msg = this.translate('fieldShouldAfter', 'messages')
                .replace('{field}', this.getLabelText())
                .replace('{otherField}', otherFieldLabelText);

			logger.debug(`validateAfter(): msg → ${msg}`);
            this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateAfter()');
            return true;
        }

        return false;
    }

    // noinspection JSUnusedGlobalSymbols
    validateBefore() {
		logger.debug('>>> Entering validateBefore()');
        const field = this.params.before;

        if (!field) {
            return false;
        }

        const value = this.model.get(this.name);
		logger.debug(`validateBefore(): value → ${value}`);
        const otherValue = this.model.get(field);
		logger.debug(`validateBefore(): otherValue → ${otherValue}`);

        if (!(value && otherValue)) {
            return;
        }

        if (moment(value).unix() >= moment(otherValue).unix()) {
            const msg = this.translate('fieldShouldBefore', 'messages')
                .replace('{field}', this.getLabelText())
                .replace('{otherField}', this.translate(field, 'fields', this.entityType));

			logger.debug(`validateBefore(): msg → ${msg}`);
            this.showValidationMessage(msg);

			logger.debug('<<< Exiting validateBefore()');
            return true;
        }
    }

    /**
     * @since 9.2.0
     */
    protected onAfterChange() {
		logger.debug('>>> Entering onAfterChange()');
        const after = this.params.after as string;

        const from = this.model.attributes[after] as string | undefined;
        const currentValue = this.model.attributes[this.name] as string | undefined;

        if (!from || !currentValue || from.length !== currentValue.length) {
            return;
        }

        if (
            this.getDateTime().toMomentDate(currentValue)
                .isBefore(this.getDateTime().toMomentDate(from))
        ) {
            this.model.set(this.name, from);
        }
		logger.debug('<<< Exiting onAfterChange()');
    }
}

export default DateFieldView;
