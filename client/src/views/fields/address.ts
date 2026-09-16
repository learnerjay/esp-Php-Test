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

/** @module views/fields/address */

import BaseFieldView, {BaseOptions, BaseParams, BaseViewSchema, FieldValidator} from 'views/fields/base';
import Varchar from 'views/fields/varchar';
import Autocomplete from 'ui/autocomplete';
const logger = console;

/**
 * Parameters.
 */
export interface AddressParams extends BaseParams {
    /**
     * Show the 'view map' button.
     */
    viewMap?: boolean;
}

/**
 * Options.
 */
export interface AddressOptions extends BaseOptions {}

/**
 * An address field.
 */
class AddressFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends AddressOptions = AddressOptions,
    P extends AddressParams = AddressParams,
> extends BaseFieldView<S, O, P> {

    readonly type: string = 'address'

    protected listTemplate = 'fields/address/detail'
    protected detailTemplate = 'fields/address/detail'
    protected editTemplate = 'fields/address/edit'
    // noinspection JSUnusedGlobalSymbols
    protected editTemplate1 = 'fields/address/edit-1'
    // noinspection JSUnusedGlobalSymbols
    protected editTemplate2 = 'fields/address/edit-2'
    // noinspection JSUnusedGlobalSymbols
    protected editTemplate3 = 'fields/address/edit-3'
    // noinspection JSUnusedGlobalSymbols
    protected editTemplate4 = 'fields/address/edit-4'
    protected searchTemplate = 'fields/address/search'
    protected listLinkTemplate = 'fields/address/list-link'

    protected postalCodeField: string
    protected streetField: string
    protected cityField: string
    protected stateField: string
    protected countryField: string

    private addressPartList: string[]

    protected validations: (FieldValidator | string)[] = [
        'required',
        'pattern',
    ]

    private maxLengthMap: Record<string, number | null>

    private subFieldMap: Record<string, string>

    private addressAttributeList: string[]

    private $street: JQuery
    private $city: JQuery
    private $country: JQuery
    private $postalCode: JQuery
    private $state: JQuery

    protected data(): Record<string, any> {
		logger.info('>>> Entering data()');
        const data = super.data();

        data.ucName = Espo.Utils.upperCaseFirst(this.name);

        this.addressPartList.forEach(item => {
            const field = this.subFieldMap[item] as string;

            data[`${item}Value`] = this.model.get(field);
        });

        if (this.isReadMode()) {
            data.formattedAddress = this.getFormattedAddress();

            data.isNone = data.formattedAddress === null;

            if (data.formattedAddress === -1) {
                data.formattedAddress = null;
                data.isLoading = true;
            }

            if (this.params.viewMap && this.canBeDisplayedOnMap()) {
                data.viewMap = true;

                data.viewMapLink = `#AddressMap/view/${this.model.entityType}/${this.model.id}/${this.name}`;
            }
        }

        if (this.isEditMode()) {
            data.stateMaxLength = this.maxLengthMap.state;
            data.streetMaxLength = this.maxLengthMap.street;
            data.postalCodeMaxLength = this.maxLengthMap.postalCode;
            data.cityMaxLength = this.maxLengthMap.city;
            data.countryMaxLength = this.maxLengthMap.country;
        }

		logger.info('<<< Exiting data()');
        return data;
    }

    protected setupSearch() {
		logger.info('>>> Entering setupSearch()');
        this.searchData.value = this.getSearchParamsData().value ?? this.searchParams?.additionalValue;
		logger.info('<<< Exiting setupSearch()');
    }

    protected canBeDisplayedOnMap() {
		logger.info('>>> Entering canBeDisplayedOnMap()');
		logger.info('<<< Exiting canBeDisplayedOnMap()');
        return !!this.model.get(this.name + 'City') || !!this.model.get(this.name + 'PostalCode');
    }

    private getFormattedAddress(): string | null | -1 {
		logger.info('>>> Entering getFormattedAddress()');
        let isNotEmpty = false;
        let isSet = false;
		logger.debug(`getFormattedAddress(): isNotEmpty → ${isNotEmpty}`);
		logger.debug(`getFormattedAddress(): isSet → ${isSet}`);

        this.addressAttributeList.forEach(attribute => {
            isNotEmpty = isNotEmpty || this.model.get(attribute);
            isSet = isSet || this.model.has(attribute);
        });

        const isEmpty = !isNotEmpty;

        if (isEmpty) {
            if (this.mode === this.MODE_LIST) {
                return '';
            }

            if (!isSet) {
                return -1;
            }

            return null;
        }

        const format = this.getAddressFormat();
		logger.debug(`getFormattedAddress(): format → ${format}`);

        if (format === 1) {
            return this.getFormattedAddress1();
        }

        if (format === 2) {
            return this.getFormattedAddress2();
        }

        if (format === 3) {
            return this.getFormattedAddress3();
        }

        if (format === 4) {
            return this.getFormattedAddress4();
        }

		logger.info('<<< Exiting getFormattedAddress()');
        return null;
    }

    private getFormattedAddress1(): string {
		logger.info('>>> Entering getFormattedAddress1()');
        const postalCodeValue = this.model.get(this.postalCodeField);
        const streetValue = this.model.get(this.streetField);
		logger.debug(`getFormattedAddress1(): postalCodeValue → ${postalCodeValue}`);
		logger.debug(`getFormattedAddress1(): streetValue → ${streetValue}`);
        const cityValue = this.model.get(this.cityField);
        const stateValue = this.model.get(this.stateField);
		logger.debug(`getFormattedAddress1(): cityValue → ${cityValue}`);
		logger.debug(`getFormattedAddress1(): stateValue → ${stateValue}`);
        const countryValue = this.model.get(this.countryField);

		logger.debug(`getFormattedAddress1(): countryValue → ${countryValue}`);
        let html = '';
		logger.debug(`getFormattedAddress1(): html → ${html}`);

        if (streetValue) {
            html += streetValue;
        }

        if (cityValue || stateValue || postalCodeValue) {
            if (html !== '') {
                html += '\n';
            }

            if (cityValue) {
                html += cityValue;
            }

            if (stateValue) {
                if (cityValue) {
                    html += ', ';
                }
                html += stateValue;
            }

            if (postalCodeValue) {
                if (cityValue || stateValue) {
                    html += ' ';
                }
                html += postalCodeValue;
            }
        }
        if (countryValue) {
            if (html !== '') {
                html += '\n';
            }

            html += countryValue;
        }

		logger.info('<<< Exiting getFormattedAddress1()');
        return html;
    }

    private getFormattedAddress2(): string {
		logger.info('>>> Entering getFormattedAddress2()');
        const postalCodeValue = this.model.get(this.postalCodeField);
        const streetValue = this.model.get(this.streetField);
		logger.debug(`getFormattedAddress2(): postalCodeValue → ${postalCodeValue}`);
		logger.debug(`getFormattedAddress2(): streetValue → ${streetValue}`);
        const cityValue = this.model.get(this.cityField);
        const stateValue = this.model.get(this.stateField);
		logger.debug(`getFormattedAddress2(): cityValue → ${cityValue}`);
		logger.debug(`getFormattedAddress2(): stateValue → ${stateValue}`);
        const countryValue = this.model.get(this.countryField);

		logger.debug(`getFormattedAddress2(): countryValue → ${countryValue}`);
        let html = '';
		logger.debug(`getFormattedAddress2(): html → ${html}`);

        if (streetValue) {
            html += streetValue;
        }

        if (cityValue || postalCodeValue) {
            if (html !== '') {
                html += '\n';
            }

            if (postalCodeValue) {
                html += postalCodeValue;

                if (cityValue) {
                    html += ' ';
                }
            }

            if (cityValue) {
                html += cityValue;
            }
        }

        if (stateValue || countryValue) {
            if (html !== '') {
                html += '\n';
            }

            if (stateValue) {
                html += stateValue;

                if (countryValue) {
                    html += ' ';
                }
            }

            if (countryValue) {
                html += countryValue;
            }
        }

		logger.info('<<< Exiting getFormattedAddress2()');
        return html;
    }

    private getFormattedAddress3(): string {
		logger.info('>>> Entering getFormattedAddress3()');
        const postalCodeValue = this.model.get(this.postalCodeField);
        const streetValue = this.model.get(this.streetField);
		logger.debug(`getFormattedAddress3(): postalCodeValue → ${postalCodeValue}`);
		logger.debug(`getFormattedAddress3(): streetValue → ${streetValue}`);
        const cityValue = this.model.get(this.cityField);
        const stateValue = this.model.get(this.stateField);
		logger.debug(`getFormattedAddress3(): cityValue → ${cityValue}`);
		logger.debug(`getFormattedAddress3(): stateValue → ${stateValue}`);
        const countryValue = this.model.get(this.countryField);

		logger.debug(`getFormattedAddress3(): countryValue → ${countryValue}`);
        let html = '';
		logger.debug(`getFormattedAddress3(): html → ${html}`);

        if (countryValue) {
            html += countryValue;
        }

        if (cityValue || stateValue || postalCodeValue) {
            if (html !== '') {
                html += '\n';
            }

            if (postalCodeValue) {
                html += postalCodeValue;
            }

            if (stateValue) {
                if (postalCodeValue) {
                    html += ' ';
                }
                html += stateValue;
            }

            if (cityValue) {
                if (postalCodeValue || stateValue) {
                    html += ' ';
                }
                html += cityValue;
            }
        }
        if (streetValue) {
            if (html !== '') {
                html += '\n';
            }

            html += streetValue;
        }

		logger.info('<<< Exiting getFormattedAddress3()');
        return html;
    }

    private getFormattedAddress4(): string {
		logger.info('>>> Entering getFormattedAddress4()');
        const postalCodeValue = this.model.get(this.postalCodeField);
        const streetValue = this.model.get(this.streetField);
		logger.debug(`getFormattedAddress4(): postalCodeValue → ${postalCodeValue}`);
		logger.debug(`getFormattedAddress4(): streetValue → ${streetValue}`);
        const cityValue = this.model.get(this.cityField);
        const stateValue = this.model.get(this.stateField);
		logger.debug(`getFormattedAddress4(): cityValue → ${cityValue}`);
		logger.debug(`getFormattedAddress4(): stateValue → ${stateValue}`);
        const countryValue = this.model.get(this.countryField);

		logger.debug(`getFormattedAddress4(): countryValue → ${countryValue}`);
        let html = '';
		logger.debug(`getFormattedAddress4(): html → ${html}`);

        if (streetValue) {
            html += streetValue;
        }

        if (cityValue) {
            if (html !== '') {
                html += '\n';
            }

            html += cityValue;
        }

        if (countryValue || stateValue || postalCodeValue) {
            if (html !== '') {
                html += '\n';
            }

            if (countryValue) {
                html += countryValue;
            }

            if (stateValue) {
                if (countryValue) {
                    html += ' - ';
                }

                html += stateValue;
            }

            if (postalCodeValue) {
                if (countryValue || stateValue) {
                    html += ' ';
                }

                html += postalCodeValue;
            }
        }

		logger.info('<<< Exiting getFormattedAddress4()');
        return html;
    }

    /**
     * @internal
     */
    protected _getTemplateName(): string | null {
		logger.info('>>> Entering _getTemplateName()');
        if (this.mode === this.MODE_EDIT) {
            const prop = 'editTemplate' + this.getAddressFormat().toString();
			logger.debug(`_getTemplateName(): prop → ${prop}`);

            if (prop in this) {
                return (this as any)[prop];
            }
        }

        // @todo
		logger.info('<<< Exiting _getTemplateName()');
        return super._getTemplateName();
    }

    protected getAddressFormat(): number {
		logger.info('>>> Entering getAddressFormat()');
		logger.info('<<< Exiting getAddressFormat()');
        return this.getConfig().get('addressFormat') || 1;
    }

    protected afterRender() {
		logger.info('>>> Entering afterRender()');
        if (this.mode === this.MODE_EDIT) {
            this.$street = this.$el.find(`[data-name="${this.streetField}"]`);
            this.$postalCode = this.$el.find(`[data-name="${this.postalCodeField}"]`);
            this.$state = this.$el.find(`[data-name="${this.stateField}"]`);
            this.$city = this.$el.find(`[data-name="${this.cityField}"]`);
            this.$country = this.$el.find(`[data-name="${this.countryField}"]`);

            this.$street.on('change', () => this.trigger('change'));
            this.$postalCode.on('change', () => this.trigger('change'));
            this.$state.on('change', () => this.trigger('change'));
            this.$city.on('change', () => this.trigger('change'));
            this.$country.on('change', () => this.trigger('change'));

            const countryList = this.getCountryList();
			logger.debug(`afterRender(): countryList → ${countryList}`);
            const cityList = this.getConfig().get('addressCityList') || [];
			logger.debug(`afterRender(): cityList → ${cityList}`);
            const stateList = this.getConfig().get('addressStateList') || [];
			logger.debug(`afterRender(): stateList → ${stateList}`);

            if (countryList.length) {
                const autocomplete = new Autocomplete(this.$country.get(0) as HTMLInputElement, {
                    name: this.name + 'Country',
                    triggerSelectOnValidInput: true,
                    autoSelectFirst: true,
                    handleFocusMode: 1,
                    focusOnSelect: true,
                    lookup: countryList,
                    lookupFunction: this.getCountryAutocompleteLookupFunction(countryList),
                    onSelect: () => this.trigger('change'),
                });

                this.once('render remove', () => autocomplete.dispose());
            }

            if (cityList.length) {
                const autocomplete = new Autocomplete(this.$city.get(0) as HTMLInputElement, {
                    name: this.name + 'City',
                    triggerSelectOnValidInput: true,
                    autoSelectFirst: true,
                    handleFocusMode: 1,
                    focusOnSelect: true,
                    lookup: cityList,
                    onSelect: () => this.trigger('change'),
                });

                this.once('render remove', () => autocomplete.dispose());
            }

            if (stateList.length) {
                const autocomplete = new Autocomplete(this.$state.get(0) as HTMLInputElement, {
                    name: this.name + 'State',
                    triggerSelectOnValidInput: true,
                    autoSelectFirst: true,
                    handleFocusMode: 1,
                    focusOnSelect: true,
                    lookup: stateList,
                    onSelect: () => this.trigger('change'),
                });

				logger.debug(`afterRender(): autocomplete → ${autocomplete}`);
                this.once('render remove', () => autocomplete.dispose());
            }

            this.controlStreetTextareaHeight();
            this.$street.on('input', () => this.controlStreetTextareaHeight());
			logger.info('<<< Exiting afterRender()');
        }
    }

    private controlStreetTextareaHeight(lastHeight?: number) {
		logger.info(`>>> Entering controlStreetTextareaHeight(lastHeight=${lastHeight})`);
        const scrollHeight = this.$street.prop('scrollHeight');
        const clientHeight = this.$street.prop('clientHeight');
		logger.debug(`controlStreetTextareaHeight(lastHeight=${lastHeight}): scrollHeight → ${scrollHeight}`);
		logger.debug(`controlStreetTextareaHeight(lastHeight=${lastHeight}): clientHeight → ${clientHeight}`);

        if (typeof lastHeight === 'undefined' && clientHeight === 0) {
            setTimeout(this.controlStreetTextareaHeight.bind(this), 10);

            return;
        }

        if (clientHeight === lastHeight) return;

        if (scrollHeight > clientHeight + 1) {
            const rows = this.$street.prop('rows');
			logger.debug(`controlStreetTextareaHeight(lastHeight=${lastHeight}): rows → ${rows}`);
            this.$street.attr('rows', rows + 1);

            this.controlStreetTextareaHeight(clientHeight);
        }

        if (((this.$street.val() ?? '') as string).length === 0) {
            this.$street.attr('rows', 1);
        }
		logger.info(`<<< Exiting controlStreetTextareaHeight(lastHeight=${lastHeight})`);
    }

    protected setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.addActionHandler('viewMap', (e) => this.viewMapHandler(e));

        this.maxLengthMap = {};

		logger.debug(`setup(): this.maxLengthMap → ${this.maxLengthMap}`);
        const actualAttributePartList: string[] = this.getMetadata().get(['fields', this.type, 'actualFields']) ??
            [
                'street',
                'city',
                'state',
                'country',
                'postalCode',
            ];

        this.addressAttributeList = [];
        this.addressPartList = [];
		logger.debug(`setup(): this.addressAttributeList → ${this.addressAttributeList}`);
        this.subFieldMap = {};

		logger.debug(`setup(): this.addressPartList → ${this.addressPartList}`);
        actualAttributePartList.forEach(item => {
            const attribute = this.name + Espo.Utils.upperCaseFirst(item);
			logger.debug(`setup(): attribute → ${attribute}`);
			logger.debug(`setup(): this.subFieldMap → ${this.subFieldMap}`);

            this.addressAttributeList.push(attribute);
            this.addressPartList.push(item);

            // @ts-ignore
            this[item + 'Field'] = attribute;

            this.subFieldMap[item] = attribute;

            if (this.entityType) {
                this.maxLengthMap[item] =
                    this.getMetadata().get(['entityDefs', this.entityType, 'fields', attribute, 'maxLength']);
					logger.info('<<< Exiting setup()');
            }
        });
    }

    private viewMapHandler(e: MouseEvent) {
		logger.info(`>>> Entering viewMapHandler(e=${e})`);
        e.preventDefault();
        e.stopPropagation();

        this.viewMapAction();
		logger.info(`<<< Exiting viewMapHandler(e=${e})`);
    }

    validateRequired(): boolean {
		logger.info('>>> Entering validateRequired()');
        const validate = (name: string) => {
            if (!this.model.isRequired(name)) {
                return false;
            }

            if (this.model.get(name) !== null) {
                return false;
            }

            const msg = this.translate('fieldIsRequired', 'messages')
                .replace('{field}', this.translate(name, 'fields', this.entityType));

            this.showValidationMessage(msg, `[data-name="${name}"]`);

            return true;
        };

        let result = false;

        this.getSubItems().forEach(item => {
            result = validate(item.field) || result;
        });

		logger.debug(`validateRequired(): result → ${result}`);
		logger.info('>>> Entering getSubItems()');
		logger.info('<<< Exiting getSubItems()');
		logger.info('<<< Exiting validateRequired()');
        return result;
    }

    private getSubItems(): {item: string, field: string}[] {
        return this.addressPartList.map(it => {
            return {
                item: it,
                field: this.subFieldMap[it] as string,
            };
        })
    }

    isRequired(): boolean {
		logger.info('>>> Entering isRequired()');
        for (const item of this.getSubItems()) {
            if (this.model.getFieldParam(item.field, 'required')) {
                return true;
            }
        }

		logger.info('<<< Exiting isRequired()');
        return false;
    }

    // noinspection JSUnusedGlobalSymbols
    protected validatePattern() {
		logger.info('>>> Entering validatePattern()');
        const fieldList = [
            this.postalCodeField,
            this.stateField,
            this.cityField,
            this.countryField,
        ];

        let result = false;
		logger.debug(`validatePattern(): result → ${result}`);

        for (const field of fieldList) {
            result = Varchar.prototype.fieldValidatePattern.call(this, field) || result;
        }

		logger.info('<<< Exiting validatePattern()');
        return result;
    }

    fetch(): Record<string, unknown> {
		logger.info('>>> Entering fetch()');
		const _start_fetch_606 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_606} ms`);
        const data = {} as any;

        data[this.postalCodeField] = this.$postalCode.val()?.toString().trim();
        data[this.streetField] = this.$street.val()?.toString().trim();
        data[this.stateField] = this.$state.val()?.toString().trim();
        data[this.cityField] = this.$city.val()?.toString().trim();
        data[this.countryField] = this.$country.val()?.toString().trim();

        const attributeList = [
            this.postalCodeField,
            this.streetField,
            this.stateField,
            this.cityField,
            this.countryField,
        ];

        attributeList.forEach(attribute => {
            if (data[attribute] === '') {
                data[attribute] = null;
            }
        });

		logger.info('<<< Exiting fetch()');
        return data;
    }

    fetchSearch(): Record<string, any> | null {
		logger.info('>>> Entering fetchSearch()');
        const value = this.$el.find('input.main-element')
            .val()
            .toString()
            .trim();

		logger.debug(`fetchSearch(): value → ${value}`);
        if (!value) {
            return null;
        }

		logger.info('<<< Exiting fetchSearch()');
        return {
            type: 'or',
            value: [
                {
                    type: 'like',
                    field: this.postalCodeField,
                    value: value + '%'
                },
                {
                    type: 'like',
                    field: this.streetField,
                    value: value + '%'
                },
                {
                    type: 'like',
                    field: this.cityField,
                    value: value + '%'
                },
                {
                    type: 'like',
                    field: this.stateField,
                    value: value + '%'
                },
                {
                    type: 'like',
                    field: this.countryField,
                    value: value + '%'
                }
            ],
            data: {
                value: value
            }
        };
    }

    private async viewMapAction() {
		logger.info('>>> Entering viewMapAction()');
        const view = await this.createView('mapDialog', 'views/modals/view-map', {
            model: this.model,
            field: this.name,
        });

        await view.render();
		logger.info('<<< Exiting viewMapAction()');
    }

    private getCountryList(): string[] {
		logger.info('>>> Entering getCountryList()');
        const list = (this.getHelper().getAppParam('addressCountryData') || {}).list || [];

		logger.debug(`getCountryList(): list → ${list}`);
        if (list.length) {
            return list;
        }

		logger.info('<<< Exiting getCountryList()');
        return [];
    }

    private getCountryAutocompleteLookupFunction(
        fullList: string[]
    ): ((query: string) => Promise<{value: string}[]>) | undefined {
		logger.info(`>>> Entering getCountryAutocompleteLookupFunction(fullList=${fullList})`);
        const list: string[] = (this.getHelper().getAppParam('addressCountryData') || {}).preferredList || [];

        if (!list.length) {
            return undefined;
        }

        return (query: string) => {
            if (query.length === 0) {
                const result = list.map(item => ({value: item}));
				logger.debug(`getCountryAutocompleteLookupFunction(fullList=${fullList}): result → ${result}`);

                return Promise.resolve(result);
            }

            const queryLowerCase = query.toLowerCase();
			logger.debug(`getCountryAutocompleteLookupFunction(fullList=${fullList}): queryLowerCase → ${queryLowerCase}`);

            const result = fullList
                .filter(item => {
                    if (item.toLowerCase().indexOf(queryLowerCase) === 0) {
                        return item.length !== queryLowerCase.length;
                    }
                })
                .map(item => ({value: item}));

		logger.info(`<<< Exiting getCountryAutocompleteLookupFunction(fullList=${fullList})`);
            return Promise.resolve(result);
        };
    }
}

export default AddressFieldView;
