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

/** @module views/fields/enumeration */

import BaseFieldView, {BaseOptions as BaseOptions, BaseParams as BaseParams, BaseViewSchema} from 'views/fields/base';
import MultiSelect from 'ui/multi-select';
import Select from 'ui/select'
import _ from 'underscore';
import Utils from 'utils';
const logger = console;

type OptionItemHandler = (item: {value: string}) => {
    text?: string,
    style?: 'default' | 'danger' | 'success' | 'warning' | 'info' | null,
    color?: string | null,
};

export type StyleMap = Record<string, 'warning' | 'danger' | 'success' | 'info' | 'primary' | 'default'>;

/**
 * Parameters.
 */
export interface EnumParams extends BaseParams {
    /**
     * Select options.
     */
    options?: string[];
    /**
     * Required.
     */
    required?: boolean;
    /**
     * A translation string. E.g. `Global.scopeNames`.
     */
    translation?: string;
    /**
     * Display as label.
     */
    displayAsLabel?: boolean;
    /**
     * A label type.
     */
    labelType?: 'regular' | 'state';
    /**
     * A reference to options. E.g. `Account.industry`.
     */
    optionsReference?: string;
    /**
     * An options metadata path.
     */
    optionsPath?: string;
    /**
     * To sort options.
     */
    isSorted?: boolean;
    /**
     * A style map.
     */
    style?: StyleMap;
    /**
     * Option translations.
     */
    translatedOptions?: Record<string, string>;
}

/**
 * Options.
 */
export interface EnumOptions extends BaseOptions {
    /**
     * Handles an option item to override the label or add a style.
     * @since 10.0.0
     */
    optionItemHandler?: OptionItemHandler;
    /**
     * Option translations.
     */
    translatedOptions?: Record<string, string>;
    /**
     * @internal
     */
    customOptionList?: string[];
}

/**
 * An enum field (select-box).
 */
class EnumFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends EnumOptions = EnumOptions,
    P extends EnumParams = EnumParams,
> extends BaseFieldView<S, O, P> {

    readonly type = 'enum'

    protected listTemplate = 'fields/enum/list'
    protected listLinkTemplate = 'fields/enum/list-link'
    protected detailTemplate = 'fields/enum/detail'
    protected editTemplate = 'fields/enum/edit'
    protected searchTemplate = 'fields/enum/search'

    protected translatedOptions: Record<string, string> | null = null

    /**
     * @todo Remove? Always treat as true.
     * @internal
     */
    protected fetchEmptyValueAsNull = true

    protected searchTypeList = [
        'anyOf',
        'noneOf',
        'isEmpty',
        'isNotEmpty',
    ]

    protected validationElementSelector = '.selectize-control'

    protected nativeSelect: boolean = false;

    protected optionItemHandler: OptionItemHandler | null = null

    private styleMap: StyleMap | null = null

    private originalOptionList: string[] | null = null

    protected data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.translatedOptions = this.translatedOptions;
		logger.debug(`data(): data.translatedOptions → ${data.translatedOptions}`);

        const value = this.model.get(this.name);
		logger.debug(`data(): value → ${value}`);

        if (this.isReadMode() && this.styleMap) {
            data.style = this.styleMap[value || ''] || 'default';
        }

		logger.debug(`data(): data.style → ${data.style}`);
        data.styleMap = this.styleMap;
		logger.debug(`data(): data.styleMap → ${data.styleMap}`);

        if (this.isReadMode()) {
            if (!this.params.displayAsLabel) {
                data.class = 'text';
            } else {
                if (this.params.labelType === 'state') {
                    data.class = 'label label-md label-state label';
                } else {
                    data.class = data.style && data.style !== 'default' ?
                        'label label-md label' :
                        'text';
                }
            }
        }

		logger.debug(`data(): data.class → ${data.class}`);
        const translationKey = value ?? '';

        if (
            typeof value !== 'undefined' && value !== null && value !== ''
            ||
            translationKey === '' && (
                translationKey in (this.translatedOptions || {}) &&
                (this.translatedOptions || {})[translationKey] !== ''
            )
        ) {
			logger.debug(`data(): translationKey → ${translationKey}`);
            data.isNotEmpty = true;
        }

		logger.debug(`data(): data.isNotEmpty → ${data.isNotEmpty}`);
        data.valueIsSet = this.model.has(this.name);

        if (data.isNotEmpty) {
            data.valueTranslated =
                this.translatedOptions ?
                    (this.translatedOptions[translationKey] || value) :
                    this.getLanguage().translateOption(translationKey, this.name, this.entityType);
        }

        if (this.isEditMode()) {
            data.nativeSelect = this.nativeSelect;
        }

		logger.debug(`data(): data.nativeSelect → ${data.nativeSelect}`);
        if (this.isReadMode() && this.optionItemHandler && this.model.attributes[this.name]) {
            const item = this.optionItemHandler({value: this.model.attributes[this.name]});
			logger.debug(`data(): item → ${item}`);

            if (item.color != null) {
                data.color = item.color;
                data.hasColor = true;
            }
        }

		logger.debug(`data(): data.color → ${data.color}`);
		logger.debug('<<< Exiting data()');
        return data;
    }

    protected setup() {
		logger.debug('>>> Entering setup()');
        if (!this.params.options) {
            // @todo Revise.
            const methodName = 'get' + Utils.upperCaseFirst(this.name) + 'Options';
			logger.debug(`setup(): methodName → ${methodName}`);

            if (typeof (this.model as any)[methodName] === 'function') {
                this.params.options = (((this.model as any)[methodName] as any).call(this.model)) as string[];
            }
        }

        if (this.options.optionItemHandler) {
            this.optionItemHandler = this.options.optionItemHandler;
        }

		logger.debug(`setup(): this.optionItemHandler → ${this.optionItemHandler}`);
        this.styleMap = this.params.style ?? this.model.getFieldParam(this.name, 'style') ?? {};

        let optionsPath = this.params.optionsPath;
		logger.debug(`setup(): optionsPath → ${optionsPath}`);
        const optionsReference = this.params.optionsReference ?? null;

        if (!optionsPath && optionsReference) {
            const [refEntityType, refField] = optionsReference.split('.');

            optionsPath = `entityDefs.${refEntityType}.fields.${refField}.options`;

            if (!this.styleMap || Object.keys(this.styleMap).length === 0) {
                this.styleMap = this.getMetadata().get(`entityDefs.${refEntityType}.fields.${refField}.style`) || {};
            }
        }

        if (optionsPath) {
            this.params.options = Utils.clone(this.getMetadata().get(optionsPath)) || [];
        }

        this.setupOptions();

        if ('translatedOptions' in this.options) {
            this.translatedOptions = this.options.translatedOptions ?? null;
        }

		logger.debug(`setup(): this.translatedOptions → ${this.translatedOptions}`);
        if ('translatedOptions' in this.params) {
            this.translatedOptions = this.params.translatedOptions ?? null;
        }

        this.setupTranslation();

        if (this.translatedOptions === null) {
            const translations = (this.getLanguage().translate(this.name, 'options', this.model.entityType) ?? {}) as any;

            if (translations === this.name) {
                this.translatedOptions = null;
            } else {
                this.translatedOptions = translations;
            }
        }

        if (this.params.isSorted && this.translatedOptions) {
            const translations = this.translatedOptions;

            this.params.options = Utils.clone(this.params.options) ?? [];

            this.params.options = this.params.options.sort((v1, v2) => {
                return (translations[v1] || v1)
                    .localeCompare(translations[v2] || v2);
            });
        }

        if (this.options.customOptionList) {
            this.setOptionList(this.options.customOptionList);
			logger.debug('<<< Exiting setup()');
        }
    }

    protected setupTranslation() {
		logger.debug('>>> Entering setupTranslation()');
        let translation = this.params.translation;
        const optionsReference = this.params.optionsReference;
		logger.debug(`setupTranslation(): translation → ${translation}`);

        if (!translation && optionsReference) {
            const [refEntityType, refField] = optionsReference.split('.');

            translation = `${refEntityType}.options.${refField}`;
        }

        if (!translation) {
            return;
        }

        this.translatedOptions = null;

		logger.debug(`setupTranslation(): this.translatedOptions → ${this.translatedOptions}`);
        if (!this.params.options) {
            return;
        }

        const obj = this.getLanguage().translatePath(translation) as Record<string, string>;
		logger.debug(`setupTranslation(): obj → ${obj}`);

        const map = {} as Record<string, any>;

        this.params.options.forEach(item => {
            if (typeof obj === 'object' && item in obj) {
                map[item] = obj[item];

                return;
            }

            if (
                Array.isArray(obj) &&
                typeof item === 'number' &&
                typeof obj[item] !== 'undefined'
            ) {
                map[(item as number).toString()] = obj[item];

                return;
            }

            map[item] = item;
        });

        const value = this.model.get(this.name);
		logger.debug(`setupTranslation(): value → ${value}`);

        if ((value || value === '') && !(value in map)) {
            if (typeof obj === 'object' && value in obj) {
                map[value] = obj[value];
            }
        }

        this.translatedOptions = map;
		logger.debug('<<< Exiting setupTranslation()');
    }

    /**
     * Set up options.
     */
    protected setupOptions() {}

    /**
     * Set translated options.
     *
     * @param translatedOptions Translations.
     * @since 8.4.0
     */
    setTranslatedOptions(translatedOptions: Record<string, string>) {
		logger.debug(`>>> Entering setTranslatedOptions(translatedOptions=${translatedOptions})`);
        this.translatedOptions = translatedOptions;
		logger.debug(`<<< Exiting setTranslatedOptions(translatedOptions=${translatedOptions})`);
    }

    /**
     * Set an option list.
     *
     * @param optionList An option list.
     */
    async setOptionList(optionList: string[]) {
		logger.debug(`>>> Entering setOptionList(optionList=${optionList})`);
        const previousOptions = this.params.options;

        if (!this.originalOptionList) {
            this.originalOptionList = this.params.options ?? null
        }

		logger.debug(`setOptionList(optionList=${optionList}): this.originalOptionList → ${this.originalOptionList}`);
        const newOptions = Utils.clone(optionList) || [];
		logger.debug(`setOptionList(optionList=${optionList}): newOptions → ${newOptions}`);

        this.params.options = newOptions;

        const isChanged = !_(previousOptions).isEqual(optionList);
		logger.debug(`setOptionList(optionList=${optionList}): isChanged → ${isChanged}`);

        if (!this.isEditMode() || !isChanged) {
			logger.debug(`<<< Exiting setOptionList(optionList=${optionList})`);
            return Promise.resolve();
        }

        let triggerChange = false;
		logger.debug(`setOptionList(optionList=${optionList}): triggerChange → ${triggerChange}`);
        const currentValue = this.model.get(this.name);
		logger.debug(`setOptionList(optionList=${optionList}): currentValue → ${currentValue}`);

        if (!newOptions.includes(currentValue) && this.isReady) {
            this.model.set(this.name, newOptions[0] ?? null, {silent: true});

            triggerChange = true;
        }

        await this.reRender();

        if (triggerChange) {
            this.trigger('change');
        }
    }

    /**
     * Reset a previously set option list.
     */
    resetOptionList(): Promise<unknown> {
        if (!this.originalOptionList) {
			logger.debug('>>> Entering resetOptionList()');
			logger.debug('<<< Exiting resetOptionList()');
            return Promise.resolve();
        }

        const previousOptions = this.params.options;

        this.params.options = Utils.clone(this.originalOptionList);

        const isChanged = !_(previousOptions).isEqual(this.originalOptionList);
		logger.debug(`resetOptionList(): isChanged → ${isChanged}`);

        if (!this.isEditMode() || !isChanged) {
            return Promise.resolve();
        }

        if (this.isRendered()) {
            return this.reRender();
        }

        return Promise.resolve();
    }

    protected setupSearch() {
		logger.debug('>>> Entering setupSearch()');
        this.addHandler('change', 'select.search-type', (_e, target) => {
            this.handleSearchType((target as HTMLSelectElement).value);
        });
		logger.debug('<<< Exiting setupSearch()');
    }

    protected handleSearchType(type: string) {
		logger.debug(`>>> Entering handleSearchType(type=${type})`);
        const $inputContainer = this.$el.find('div.input-container');

        if (['anyOf', 'noneOf'].includes(type)) {
            $inputContainer.removeClass('hidden');
        } else {
            $inputContainer.addClass('hidden');
			logger.debug(`<<< Exiting handleSearchType(type=${type})`);
        }
    }

    protected afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.isSearchMode()) {
            this.$element = this.$el.find('.main-element');

            const type = this.$el.find('select.search-type').val();
			logger.debug(`afterRender(): type → ${type}`);

            this.handleSearchType(type);

            const valueList = this.getSearchParamsData().valueList ?? this.searchParams?.value ?? [];
			logger.debug(`afterRender(): valueList → ${valueList}`);

            this.$element?.val(valueList.join(':,:'));

            const items = [] as Record<string, any>[];

            (this.params.options ?? []).forEach(value => {
                let label = this.getLanguage().translateOption(value, this.name, this.entityType);
				logger.debug(`afterRender(): label → ${label}`);

                if (this.translatedOptions && value in this.translatedOptions) {
                    label = this.translatedOptions[value];
                }

                if (label === '') {
                    return;
                }

                items.push({
                    value: value,
                    text: label,
                });
            });

            const multiSelectOptions = {
                items: items,
                delimiter: ':,:',
                matchAnyWord: true,
            };

            MultiSelect.init(this.$element as any, multiSelectOptions);

            this.$el.find('.selectize-dropdown-content').addClass('small');
            this.$el.find('select.search-type').on('change', () => this.trigger('change'));
            this.$element?.on('change', () => this.trigger('change'));
        }

        if ((this.isEditMode() || this.isSearchMode()) && !this.nativeSelect) {
			logger.debug('<<< Exiting afterRender()');
            Select.init(this.$element as any, {
                matchAnyWord: true,
                itemHandler: this.optionItemHandler,
            });
        }
    }

    focusOnInlineEdit() {
		logger.debug('>>> Entering focusOnInlineEdit()');
        Select.focus(this.$element as any);
		logger.debug('<<< Exiting focusOnInlineEdit()');
    }

    validateRequired() {
		logger.debug('>>> Entering validateRequired()');
        if (this.isRequired()) {
            if (!this.model.get(this.name)) {
                const msg = this.translate('fieldIsRequired', 'messages')
                    .replace('{field}', this.getLabelText());

				logger.debug(`validateRequired(): msg → ${msg}`);
                this.showValidationMessage(msg);

                return true;
            }
        }

		logger.debug('<<< Exiting validateRequired()');
        return false;
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        let value = this.$element?.val() as string | null;

		logger.info(`fetch(): API call took ${Date.now() - _start} ms`);
		logger.debug(`fetch(): value → ${value}`);
        if (this.fetchEmptyValueAsNull && !value) {
            value = null;
        }

        const data = {} as Record<string, any>;

        data[this.name] = value;

		logger.debug('<<< Exiting fetch()');
        return data;
    }

    protected parseItemForSearch(item: string): string {
		logger.debug(`>>> Entering parseItemForSearch(item=${item})`);
		logger.debug(`<<< Exiting parseItemForSearch(item=${item})`);
        return item;
    }

    fetchSearch() {
		logger.debug('>>> Entering fetchSearch()');
        const type = this.fetchSearchType();

		logger.debug(`fetchSearch(): type → ${type}`);
        let list = ((this.$element?.val() ?? '') as string).split(':,:');
		logger.debug(`fetchSearch(): list → ${list}`);

        if (list.length === 1 && list[0] === '') {
            list = [];
        }

        list.forEach((item, i) => {
            list[i] = this.parseItemForSearch(item);
        });

        if (type === 'anyOf') {
            if (list.length === 0) {
                return {
                    type: 'any',
                    data: {
                        type: 'anyOf',
                        valueList: list,
                    },
                };
            }

            return {
                type: 'in',
                value: list,
                data: {
                    type: 'anyOf',
                    valueList: list,
                },
            };
        }

        if (type === 'noneOf') {
            if (list.length === 0) {
                return {
                    type: 'any',
                    data: {
                        type: 'noneOf',
                        valueList: list,
                    },
                };
            }

            return {
                type: 'or',
                value: [
                    // Don't change order.
                    {
                        type: 'notIn',
                        value: list,
                        attribute: this.name,
                    },
                    {
                        type: 'isNull',
                        attribute: this.name,
                    },
                ],
                data: {
                    type: 'noneOf',
                    valueList: list,
                },
            };
        }

        if (type === 'isEmpty') {
            return {
                type: 'or',
                value: [
                    {
                        type: 'isNull',
                        attribute: this.name,
                    },
                    {
                        type: 'equals',
                        value: '',
                        attribute: this.name,
                    }
                ],
                data: {
                    type: 'isEmpty',
                },
            };
        }

        if (type === 'isNotEmpty') {
            const value = [
                {
                    type: 'isNotNull',
                    attribute: this.name,
                },
            ] as Record<string, any>[];

            if (!this.model.getFieldParam(this.name, 'notStorable')) {
                value.push({
                    type: 'notEquals',
                    value: '',
                    attribute: this.name,
                });
            }

            return {
                type: 'and',
                value: value,
                data: {
                    type: 'isNotEmpty',
                },
            };
        }

		logger.debug('<<< Exiting fetchSearch()');
        return null;
    }

    protected getSearchType(): string {
		logger.debug('>>> Entering getSearchType()');
		logger.debug('<<< Exiting getSearchType()');
        return this.getSearchParamsData().type ?? 'anyOf';
    }
}

export default EnumFieldView;
