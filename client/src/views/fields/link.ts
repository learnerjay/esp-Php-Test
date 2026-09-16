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

import BaseFieldView, {BaseOptions, BaseParams, BaseViewSchema} from 'views/fields/base';
import RecordModal from 'helpers/record-modal';
import Autocomplete from 'ui/autocomplete';
import CascadeLinksHelper from 'helpers/field/cascade-links';
import Ajax from 'ajax';
import Ui from 'ui';
import {AdvancedFilter} from 'search-manager';
import Model from 'model';
import {AjaxPromise} from 'util/ajax';
import {SelectRelatedHandler, SelectFieldHandler} from 'contracts/relation';
import CreateRelatedHandler from 'handlers/create-related';
const logger = console;

/**
 * Parameters.
 */
export interface LinkParams extends BaseParams {
    /**
     * Required.
     */
    required?: boolean;
    /**
     * Autocomplete on empty input.
     */
    autocompleteOnEmpty?: boolean;
    /**
     * Show 'Create' button.
     */
    createButton?: boolean;
    /**
     * An entity type.
     *
     * @since 9.1.0
     */
    entity?: string;
}

/**
 * Options.
 */
export interface LinkOptions extends BaseOptions {
    /**
     * Disable create button in the select modal.
     */
    createDisabled?: boolean;
    /**
     * Cascading fields logic.
     *
     * @since 10.0.0
     */
    cascadingLogic?: CascadingLogic;
    /**
     * A foreign entity type.
     */
    foreignScope?: string;
}

interface CascadingLogic {
    items: {
        localField: string,
        foreignField: string,
        matchRequired: boolean,
    }[]
}

interface SelectFilters {
    bool?: string[];
    advanced?: Object;
    primary?: string;
    orderBy?: string;
    order?: 'asc'|'desc';
}

/**
 * A link field (belongs-to relation).
 */
class LinkFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends LinkOptions = LinkOptions,
    P extends LinkParams = LinkParams,
> extends BaseFieldView<S, O, P> {

    readonly type: string = 'link'

    protected listTemplate = 'fields/link/list'
    protected detailTemplate = 'fields/link/detail'
    protected editTemplate = 'fields/link/edit'
    protected searchTemplate = 'fields/link/search'

    /**
     * A name attribute name.
     */
    protected nameName: string

    /**
     * An ID attribute name.
     */
    protected idName: string

    /**
     * A foreign entity type.
     */
    protected foreignScope: string

    /**
     * A select-record view.
     */
    protected selectRecordsView: string = 'views/modals/select-records'

    /**
     * Autocomplete disabled.
     */
    protected autocompleteDisabled: boolean = false

    /**
     * Create disabled.
     */
    protected createDisabled: boolean = false

    /**
     * To display the create button.
     */
    protected createButton: boolean = false

    /**
     * Force create button even is disabled in clientDefs > relationshipPanels.
     */
    protected forceCreateButton: boolean = false

    /**
     * A search type list.
     */
    protected searchTypeList: string[] = [
        'is',
        'isEmpty',
        'isNotEmpty',
        'isNot',
        'isOneOf',
        'isNotOneOf',
    ]

    /**
     * A primary filter list that will be available when selecting a record.
     */
    protected selectFilterList: string[] | null = null

    /**
     * A select primary filter.
     */
    protected selectPrimaryFilterName: string[] | null = null

    /**
     * A select bool filter list.
     */
    protected selectBoolFilterList: string[] | null = null

    /**
     * An autocomplete max record number.
     */
    protected autocompleteMaxCount: number | null = null

    /**
     * Select all attributes.
     */
    protected forceSelectAllAttributes: boolean = false

    protected mandatorySelectAttributeList: string[] | null = null

    /**
     * Trigger autocomplete on empty input.
     */
    protected autocompleteOnEmpty: boolean = false

    /**
     * A link element class name. Applicable in the detail mode.
     *
     * @since 9.1.6
     */
    protected linkClass: string | null = null

    /**
     * @since 9.2.5
     */
    protected foreignNameAttribute: string

    /**
     * Panel definitions.
     */
    protected panelDefs: Record<string, any>

    private $elementName: JQuery
    private $elementId: JQuery

    private _dependantForeignMap: Record<string, string>

    protected data(): Record<string, any> {
		logger.info('>>> Entering data()');
        let nameValue = this.model.has(this.nameName) ?
            this.model.get(this.nameName) :
            this.model.get(this.idName);

        if (nameValue === null) {
            nameValue = this.model.get(this.idName);
			logger.debug(`data(): nameValue → ${nameValue}`);
        }

        if (this.isReadMode() && !nameValue && this.model.get(this.idName)) {
            nameValue = this.translate(this.foreignScope, 'scopeNames');
        }

        let iconHtml = null;
		logger.debug(`data(): iconHtml → ${iconHtml}`);

        if (this.isDetailMode() || this.isListMode()) {
            iconHtml = this.getHelper().getScopeColorIconHtml(this.foreignScope);
        }

        const createButton = this.createButton && (!this.createDisabled || this.forceCreateButton);
		logger.debug(`data(): createButton → ${createButton}`);

        let linkClass = this.linkClass;
		logger.debug(`data(): linkClass → ${linkClass}`);

        if (!linkClass && this.isDetailMode()) {
            linkClass = 'text-record';
        }

		logger.info('<<< Exiting data()');
        return {
            ...super.data(),
            idName: this.idName,
            nameName: this.nameName,
            idValue: this.model.get(this.idName),
            nameValue: nameValue,
            foreignScope: this.foreignScope,
            valueIsSet: this.model.has(this.idName),
            iconHtml: iconHtml,
            url: this.getUrl(),
            createButton: createButton,
            linkClass: linkClass,
        };
    }

    protected getUrl(): string | null {
		logger.info('>>> Entering getUrl()');
        const id = this.model.get(this.idName);

		logger.debug(`getUrl(): id → ${id}`);
        if (!id) {
            return null;
        }

		logger.info('<<< Exiting getUrl()');
        return `#${this.foreignScope}/view/${id}`;
    }

    /**
     * Get advanced filters (field filters) to be applied when select a record.
     * Can be extended.
     */
    protected getSelectFilters(): Record<string, AdvancedFilter> | null {
		logger.info('>>> Entering getSelectFilters()');
        return null;
    }

    /**
     * Get a select bool filter list. Applied when select a record.
     * Can be extended.
     */
    protected getSelectBoolFilterList(): string[] | null {
		logger.info('>>> Entering getSelectBoolFilterList()');
		logger.info('<<< Exiting getSelectBoolFilterList()');
        return this.selectBoolFilterList;
    }

    /**
     * Get a select primary filter. Applied when select a record.
     * Can be extended.
     */
    protected getSelectPrimaryFilterName(): string[] | null {
		logger.info('>>> Entering getSelectPrimaryFilterName()');
		logger.info('<<< Exiting getSelectPrimaryFilterName()');
        return this.selectPrimaryFilterName;
    }

    /**
     * Get a primary filter list that will be available when selecting a record.
     * Can be extended.
     */
    protected getSelectFilterList(): string[] | null {
		logger.info('>>> Entering getSelectFilterList()');
		logger.info('<<< Exiting getSelectFilterList()');
        return this.selectFilterList;
    }

    /**
     * Attributes to pass to a model when creating a new record.
     * Can be extended.
     */
    protected getCreateAttributes(): Record<string, unknown> | null {
		logger.info('>>> Entering getCreateAttributes()');
        const attributeMap: Record<string, string> = this.panelDefs.createAttributeMap ?? {};

        const attributes = {} as Record<string, unknown>;

        Object.keys(attributeMap)
            .forEach(attribute => {
                attributes[attributeMap[attribute]] = this.model.get(attribute);
            });

		logger.info('<<< Exiting getCreateAttributes()');
        return {
            ...attributes,
            ...this._getCascadingCreateAttributes(),
        };
    }

    protected setup() {
		logger.info('>>> Entering setup()');
        this.addHandler('auxclick', 'a[href]:not([role="button"])', (e) => {
            this.onAuxClickLink(e as MouseEvent);
        });

        this.nameName = this.name + 'Name';
        this.idName = this.name + 'Id';
		logger.debug(`setup(): this.nameName → ${this.nameName}`);

        this.foreignScope = this.options.foreignScope || this.foreignScope;
		logger.debug(`setup(): this.idName → ${this.idName}`);

        this.foreignScope =
            this.foreignScope ??
			logger.debug(`setup(): this.foreignScope → ${this.foreignScope}`);
            this.params.entity ??
            this.model.getFieldParam(this.name, 'entity') ??
            this.model.getLinkParam(this.name, 'entity');

        this.foreignNameAttribute = this.model.getLinkParam(this.name, 'foreignName') ??
            this.getMetadata().get(`clientDefs.${this.foreignScope}.nameAttribute`) ??
            'name';

        if ('createDisabled' in this.options) {
            this.createDisabled = this.options.createDisabled as boolean;
        }

		logger.debug(`setup(): this.createDisabled → ${this.createDisabled}`);
        if (!this.isListMode()) {
            this.addActionHandler('selectLink', () => this.actionSelect());
            this.addActionHandler('clearLink', () => this.clearLink());
        }

        if (this.isSearchMode()) {
            this.addActionHandler('selectLinkOneOf', () => this.actionSelectOneOf());
            this.addActionHandler('clearLinkOneOf', (_e, target) => this.deleteLinkOneOf(target.dataset.id as string));
        }

        this.autocompleteOnEmpty = this.params.autocompleteOnEmpty || this.autocompleteOnEmpty;

		logger.debug(`setup(): this.autocompleteOnEmpty → ${this.autocompleteOnEmpty}`);
        this.createButton = this.params.createButton || this.createButton;

		logger.debug(`setup(): this.createButton → ${this.createButton}`);
        if (this.createButton && !this.getAcl().checkScope(this.foreignScope, 'create')) {
            this.createButton = false;
        }

        if (this.createButton) {
            this.addActionHandler('createLink', () => this.actionCreateLink());
        }

        if (this.entityType) {
            this.panelDefs = this.getMetadata()
                .get(`clientDefs.${this.entityType}.relationshipPanels.${this.name}`) ?? {};
        } else {
            this.panelDefs = {};
        }

		logger.debug(`setup(): this.panelDefs → ${this.panelDefs}`);
        if (this.panelDefs.createDisabled) {
            this.createDisabled = true;
			logger.info('<<< Exiting setup()');
        }
    }

    private onAuxClickLink(e: MouseEvent) {
		logger.info(`>>> Entering onAuxClickLink(e=${e})`);
        if (!this.isReadMode()) {
            return;
        }

        const isCombination = e.button === 1 && (e.ctrlKey || e.metaKey);
		logger.debug(`onAuxClickLink(e=${e}): isCombination → ${isCombination}`);

        if (!isCombination) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        this.quickView();
		logger.info(`<<< Exiting onAuxClickLink(e=${e})`);
    }

    /**
     * Select.
     *
     * @param model A model.
     */
    protected select(model: Model): Promise<void> {
		logger.info(`>>> Entering select(model=${model})`);
        this.$elementName.val(model.get(this.foreignNameAttribute) ?? model.id);
        this.$elementId.val(model.id as string);

        if (this.mode === this.MODE_SEARCH) {
            this.searchData.idValue = model.id;
            this.searchData.nameValue = model.get(this.foreignNameAttribute) ?? model.id;
        }

        this.trigger('change');

        this.controlCreateButtonVisibility();

        const attributes = {} as Record<string, any>;

        for (const [foreign, field] of Object.entries(this.getDependantForeignMap())) {
            attributes[field] = model.get(foreign);
        }

        this.getSelectFieldHandler().then(async handler => {
            this.model.setMultiple({
                ...attributes,
                ...(await handler.getAttributes(model)),
            }, {fromField: this.name});
        });

		logger.info('>>> Entering getSelectFieldHandler()');
		logger.info(`<<< Exiting select(model=${model})`);
        return Promise.resolve();
    }

    /**
     * Clear.
     */
    clearLink() {
		logger.info('>>> Entering clearLink()');
        this.$elementName.val('');
        this.$elementId.val('');

        this.trigger('change');

        this.controlCreateButtonVisibility();

        for (const [, field] of Object.entries(this.getDependantForeignMap())) {
            this.model.unset(field, {fromField: this.name})
        }

        this.getSelectFieldHandler().then(handler => {
            handler.getClearAttributes()
                .then(attributes => {
                    this.model.setMultiple(attributes, {fromField: this.name});
                });
        });
    }

    private controlCreateButtonVisibility() {
		logger.info('>>> Entering controlCreateButtonVisibility()');
        if (!this.createButton) {
            return;
        }

        const $btn = this.$el.find('[data-action="createLink"]');

        this.model.get(this.idName) ?
            $btn.addClass('hidden') :
            $btn.removeClass('hidden');
			logger.info('<<< Exiting controlCreateButtonVisibility()');
    }

    private getSelectFieldHandler(): Promise<SelectFieldHandler> {
        if (!this.panelDefs.selectFieldHandler) {
            return Promise.resolve({
                getAttributes: (_: Model) => Promise.resolve({}),
                getClearAttributes: () => Promise.resolve({}),
            });
        }

        return new Promise(async resolve => {
            const handler = this.panelDefs.selectFieldHandler;

            const Handler = await Espo.loader.requirePromise<new (...args: any[]) => SelectFieldHandler>(handler);

            // Model is passed as of v8.2.
            const handlerImplementation = new Handler(this.getHelper(), this.model);

            resolve(handlerImplementation);
        });
    }

    protected setupSearch() {
		logger.info('>>> Entering setupSearch()');
        this.searchData.oneOfIdList = this.getSearchParamsData().oneOfIdList ??
            this.searchParams?.oneOfIdList ?? [];

        this.searchData.oneOfNameHash = this.getSearchParamsData().oneOfNameHash ??
            this.searchParams?.oneOfNameHash ?? {};

        if (['is', 'isNot', 'equals'].includes(this.getSearchType())) {
            this.searchData.idValue = this.getSearchParamsData().idValue ??
                this.searchParams?.idValue ??
                this.searchParams?.value;

            this.searchData.nameValue = this.getSearchParamsData().nameValue ??
                this.searchParams?.nameValue ??
                this.searchParams?.valueName;
        }

        this.addHandler('change', 'select.search-type', (_, target) => {
            this.handleSearchType((target as HTMLSelectElement).value);
        });
		logger.info('<<< Exiting setupSearch()');
    }

    /**
     * Handle a search type.
     *
     * @param {string} type A type.
     */
    protected handleSearchType(type: string) {
		logger.info(`>>> Entering handleSearchType(type=${type})`);
        if (['is', 'isNot', 'isNotAndIsNotEmpty'].includes(type)) {
            this.$el.find('div.primary').removeClass('hidden');
        } else {
            this.$el.find('div.primary').addClass('hidden');
        }

        if (['isOneOf', 'isNotOneOf', 'isNotOneOfAndIsNotEmpty'].includes(type)) {
            this.$el.find('div.one-of-container').removeClass('hidden');
        } else {
            this.$el.find('div.one-of-container').addClass('hidden');
			logger.info(`<<< Exiting handleSearchType(type=${type})`);
        }
    }

    /**
     * Get an autocomplete max record number. Can be extended.
     */
    protected getAutocompleteMaxCount(): number {
		logger.info('>>> Entering getAutocompleteMaxCount()');
        if (this.autocompleteMaxCount) {
            return this.autocompleteMaxCount;
        }

		logger.info('<<< Exiting getAutocompleteMaxCount()');
        return this.getConfig().get('recordsPerPage') as number;
    }

    private getMandatorySelectAttributeList(): string[] {
		logger.info('>>> Entering getMandatorySelectAttributeList()');
        const list = this.mandatorySelectAttributeList || this.panelDefs.selectMandatoryAttributeList || []

        const map = this.getDependantForeignMap();
		logger.debug(`getMandatorySelectAttributeList(): map → ${map}`);

		logger.info('<<< Exiting getMandatorySelectAttributeList()');
        return [...list, ...Object.keys(map)];
    }

    private getDependantForeignMap(): Record<string, string> {
		logger.info('>>> Entering getDependantForeignMap()');
        if (this._dependantForeignMap) {
            return this._dependantForeignMap;
        }

        const map = {} as Record<string, string>;

        this.model.getFieldList()
            .filter(it => {
                return this.model.getFieldType(it) === 'foreign' &&
                    this.model.getFieldParam(it, 'link') === this.name;
            })
            .forEach(field => {
                const foreign = this.model.getFieldParam(field, 'field');
				logger.debug(`getDependantForeignMap(): foreign → ${foreign}`);

                if (!foreign) {
                    return;
                }

                map[foreign] = field ;
            });

        this._dependantForeignMap = map;

		logger.debug(`getDependantForeignMap(): this._dependantForeignMap → ${this._dependantForeignMap}`);
		logger.info('<<< Exiting getDependantForeignMap()');
        return map;
    }

    /**
     * Compose an autocomplete URL. Can be extended.
     *
     * @param q A query.
     */
    protected getAutocompleteUrl(q: string): string | Promise<string> {
		logger.info(`>>> Entering getAutocompleteUrl(q=${q})`);
        // noinspection BadExpressionStatementJS
        q;

        let url = this.foreignScope + '?maxSize=' + this.getAutocompleteMaxCount();
		logger.debug(`getAutocompleteUrl(q=${q}): url → ${url}`);

        if (!this.forceSelectAllAttributes) {
            const mandatorySelectAttributeList = this.getMandatorySelectAttributeList();
			logger.debug(`getAutocompleteUrl(q=${q}): mandatorySelectAttributeList → ${mandatorySelectAttributeList}`);

            let select = ['id', this.foreignNameAttribute];

            if (mandatorySelectAttributeList) {
                select = select.concat(mandatorySelectAttributeList);
            }

            url += '&select=' + select.join(',');
        }

        return new Promise(async resolve => {
            const filters = await this._getSelectFilters();

            if (filters.bool) {
				logger.debug(`getAutocompleteUrl(q=${q}): filters → ${filters}`);
                url += '&' + $.param({'boolFilterList': filters.bool});
				logger.info(`<<< Exiting getAutocompleteUrl(q=${q})`);
            }

            if (filters.primary) {
                url += '&' + $.param({'primaryFilter': filters.primary});
            }

            if (filters.advanced && Object.keys(filters.advanced).length) {
                url += '&' + $.param({'where': filters.advanced});
            }

            const orderBy = filters.orderBy || this.panelDefs.selectOrderBy;
            const orderDirection = filters.orderBy ? filters.order : this.panelDefs.selectOrderDirection;

            if (orderBy) {
                url += '&' + $.param({
                    orderBy: orderBy,
                    order: orderDirection || 'asc',
                });
            }

            resolve(url);
        });
    }

    protected afterRender() {
		logger.info('>>> Entering afterRender()');
        if (this.isEditMode() || this.isSearchMode()) {
            this.$elementId = this.$el.find('input[data-name="' + this.idName + '"]');
            this.$elementName = this.$el.find('input[data-name="' + this.nameName + '"]');

            this.$elementName.on('change', () => {
                if (this.$elementName.val() === '') {
                    this.clearLink();
                }
            });

            this.$elementName.on('blur', e => {
                setTimeout(() => {
                    if (!(this.mode === this.MODE_EDIT && this.model.has(this.nameName))) {
                        return;
                    }

                    (e.currentTarget as any).value =
                        this.model.get(this.nameName) || this.model.get(this.idName);
                }, 100);
            });

            const $elementName = this.$elementName;

            if (!this.autocompleteDisabled) {
                let lastAjaxPromise: AjaxPromise;

                const autocomplete = new Autocomplete(this.$elementName?.get(0) as HTMLInputElement, {
                    name: this.name,
                    handleFocusMode: 2,
                    autoSelectFirst: true,
                    forceHide: true,
                    triggerSelectOnValidInput: false,
                    catchFastEnter: true,
                    onSelect: async (item: any) => {
                        const model = await this.getModelFactory().create(this.foreignScope);

                        model.setMultiple(item.attributes);

                        await this.select(model);

                        this.$elementName.trigger('focus');
                    },
                    lookupFunction: async (query: string) => {
                        if (!this.autocompleteOnEmpty && query.length === 0) {
                            const list = await this.getOnEmptyAutocomplete();
							logger.debug(`afterRender(): list → ${list}`);

                            if (!list) {
                                return [];
                            }

                            return this._transformAutocompleteResult({list: list});
                        }

                        const url = await this.getAutocompleteUrl(query);

                        if (lastAjaxPromise && lastAjaxPromise.getReadyState() < 4) {
                            lastAjaxPromise.abort();
                        }

                        lastAjaxPromise = Ajax.getRequest(url, {q: query});

                        const response = await lastAjaxPromise;
						logger.debug(`afterRender(): response → ${response}`);

                        return this._transformAutocompleteResult(response);
                    },
                });

                this.once('render remove', () => autocomplete.dispose());

                if (this.isSearchMode()) {
                    const $elementOneOf = this.$el.find('input.element-one-of');

                    let lastAjaxPromise: AjaxPromise;

                    const autocomplete = new Autocomplete($elementOneOf.get(0), {
                        minChars: 1,
                        focusOnSelect: true,
                        handleFocusMode: 3,
                        autoSelectFirst: true,
                        triggerSelectOnValidInput: false,
                        forceHide: true,
                        onSelect: async (item: any & {attributes: Record<string, any>}) => {
                           const model = await this.getModelFactory().create(this.foreignScope);
						logger.debug(`afterRender(): model → ${model}`);

                            model.setMultiple(item.attributes);

                            this.selectOneOf([model]);

                            $elementOneOf.val('');
                            setTimeout(() => $elementOneOf.focus(), 50);
                        },
                        lookupFunction: async (query: string) => {
                            const url = await this.getAutocompleteUrl(query);
							logger.debug(`afterRender(): url → ${url}`);

                            if (lastAjaxPromise && lastAjaxPromise.getReadyState() < 4) {
                                lastAjaxPromise.abort();
                            }

                            lastAjaxPromise = Ajax.getRequest(url, {q: query});

                            const response: {list: any[]} = await lastAjaxPromise;

                            return response.list.map(item => ({
                                value: item.name,
                                attributes: item,
                            }));
                        },
                    });

					logger.debug(`afterRender(): autocomplete → ${autocomplete}`);
                    this.once('render remove', () => autocomplete.dispose());

                    this.$el.find('select.search-type').on('change', () => {
                        this.trigger('change');
                    });
                }
            }

            $elementName.on('change', () => {
                if (!this.isSearchMode() && !this.model.get(this.idName)) {
                    $elementName.val(this.model.get(this.nameName));
                }
            });
        }

        if (this.isSearchMode()) {
            const type = this.$el.find('select.search-type').val();
			logger.debug(`afterRender(): type → ${type}`);

            this.handleSearchType(type);

            if (['isOneOf', 'isNotOneOf', 'isNotOneOfAndIsNotEmpty'].includes(type)) {
                this.searchData.oneOfIdList.forEach((id: string) => {
                    this.addLinkOneOfHtml(id, this.searchData.oneOfNameHash[id]);
                });
				logger.info('<<< Exiting afterRender()');
            }
        }
    }

    private _transformAutocompleteResult(response: {list: Record<string, any>[]}): Record<string, any>[] {
		logger.info(`>>> Entering _transformAutocompleteResult(response=${response})`);
        const list: Record<string, any>[] = [];

        response.list.forEach(item => {
            const name = item[this.foreignNameAttribute] || item.name || item.id;
			logger.debug(`_transformAutocompleteResult(response=${response}): name → ${name}`);

            const attributes = item;

            if (this.foreignNameAttribute !== 'name') {
                attributes[this.foreignNameAttribute] = name;
            }

            list.push({
                id: item.id,
                name: name,
                data: item.id,
                value: name,
                attributes: attributes,
            });
        });

		logger.info(`<<< Exiting _transformAutocompleteResult(response=${response})`);
        return list;
    }

    protected getValueForDisplay(): any {
		logger.info('>>> Entering getValueForDisplay()');
		logger.info('<<< Exiting getValueForDisplay()');
        return this.model.get(this.nameName);
    }

    validateRequired() {
		logger.info('>>> Entering validateRequired()');
        if (this.isRequired()) {
            if (this.model.get(this.idName) == null) {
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

    /**
     * Delete a one-of item. For search mode.
     */
    private deleteLinkOneOf(id: string) {
		logger.info(`>>> Entering deleteLinkOneOf(id=${id})`);
        this.deleteLinkOneOfHtml(id);

        const index = this.searchData.oneOfIdList.indexOf(id);

        if (index > -1) {
            this.searchData.oneOfIdList.splice(index, 1);
        }

        delete this.searchData.oneOfNameHash[id];

        this.trigger('change');
		logger.info(`<<< Exiting deleteLinkOneOf(id=${id})`);
    }

    /**
     * Add a one-of item. For search mode.
     *
     * @param id An ID.
     * @param name A name.
     */
    private addLinkOneOf(id: string, name: string) {
		logger.info(`>>> Entering addLinkOneOf(id=${id},name=${name})`);
        const ids = this.searchData.oneOfIdList as string[];

        if (ids.includes(id)) {
            return;
        }

        ids.push(id);
        this.searchData.oneOfNameHash[id] = name;

        this.addLinkOneOfHtml(id, name);
        this.trigger('change');
		logger.info(`<<< Exiting addLinkOneOf(id=${id},name=${name})`);
    }

    /**
     * @param id An ID.
     */
    private deleteLinkOneOfHtml(id: string) {
		logger.info(`>>> Entering deleteLinkOneOfHtml(id=${id})`);
        this.$el.find('.link-one-of-container .link-' + id).remove();
		logger.info(`<<< Exiting deleteLinkOneOfHtml(id=${id})`);
    }

    /**
     * @param id An ID.
     * @param name A name.
     */
    private addLinkOneOfHtml(id: string, name: string): JQuery {
		logger.info(`>>> Entering addLinkOneOfHtml(id=${id},name=${name})`);
        const $container = this.$el.find('.link-one-of-container');

        const $el = $('<div>')
            .addClass('link-' + id)
            .addClass('list-group-item');

        $el.append(
            $('<a>')
                .attr('role', 'button')
                .addClass('pull-right')
                .attr('data-id', id)
                .attr('data-action', 'clearLinkOneOf')
                .append(
                    $('<span>').addClass('fas fa-times')
                ),
            $('<span>').text(name),
            ' '
        );

        $container.append($el);

		logger.info(`<<< Exiting addLinkOneOfHtml(id=${id},name=${name})`);
        return $el;
    }

    fetch(): Record<string, any>  {
		logger.info('>>> Entering fetch()');
		const _start_fetch_884 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_884} ms`);
        const data = {} as any;

        data[this.nameName] = this.$el.find(`[data-name="${this.nameName}"]`).val() || null;
        data[this.idName] = this.$el.find(`[data-name="${this.idName}"]`).val() || null;

		logger.info('<<< Exiting fetch()');
        return data;
    }

    fetchSearch(): Record<string, any> | null {
		logger.info('>>> Entering fetchSearch()');
        const type = this.$el.find('select.search-type').val();
        const value = this.$el.find('[data-name="' + this.idName + '"]').val();
		logger.debug(`fetchSearch(): type → ${type}`);
		logger.debug(`fetchSearch(): value → ${value}`);

        if (~['isOneOf', 'isNotOneOf'].indexOf(type) && !this.searchData.oneOfIdList.length) {
            return {
                type: 'isNotNull',
                attribute: 'id',
                data: {
                    type: type,
                },
            };
        }

        if (type === 'isEmpty') {
            return {
                type: 'isNull',
                attribute: this.idName,
                data: {
                    type: type,
                }
            };
        }

        if (type === 'isNotEmpty') {
            return {
                type: 'isNotNull',
                attribute: this.idName,
                data: {
                    type: type,
                },
            };
        }

        if (type === 'isOneOf') {
            return {
                type: 'in',
                attribute: this.idName,
                value: this.searchData.oneOfIdList,
                data: {
                    type: type,
                    oneOfIdList: this.searchData.oneOfIdList,
                    oneOfNameHash: this.searchData.oneOfNameHash,
                },
            };
        }

        if (type === 'isNotOneOf') {
            return {
                type: 'or',
                value: [
                    {
                        type: 'notIn',
                        attribute: this.idName,
                        value: this.searchData.oneOfIdList,
                    },
                    {
                        type: 'isNull',
                        attribute: this.idName,
                    },
                ],
                data: {
                    type: type,
                    oneOfIdList: this.searchData.oneOfIdList,
                    oneOfNameHash: this.searchData.oneOfNameHash,
                }
            };
        }

        if (type === 'isNotOneOfAndIsNotEmpty') {
            return {
                type: 'notIn',
                attribute: this.idName,
                value: this.searchData.oneOfIdList,
                data: {
                    type: type,
                    oneOfIdList: this.searchData.oneOfIdList,
                    oneOfNameHash: this.searchData.oneOfNameHash,
                },
            };
        }

        if (type === 'isNot') {
            if (!value) {
                return null;
            }

            const nameValue = this.$el.find('[data-name="' + this.nameName + '"]').val();

            return {
                type: 'or',
                value: [
                    {
                        type: 'notEquals',
                        attribute: this.idName,
                        value: value
                    },
                    {
                        type: 'isNull',
                        attribute: this.idName,
                    }
                ],
                data: {
                    type: type,
                    idValue: value,
                    nameValue: nameValue,
                }
            };
        }

        if (type === 'isNotAndIsNotEmpty') {
            if (!value) {
                return null;
            }

            const nameValue = this.$el.find('[data-name="' + this.nameName + '"]').val();

            return {
                type: 'notEquals',
                attribute: this.idName,
                value: value,
                data: {
                    type: type,
                    idValue: value,
                    nameValue: nameValue,
                },
            };
        }

        if (!value) {
            return null;
        }

        const nameValue = this.$el.find('[data-name="' + this.nameName + '"]').val();

		logger.info('<<< Exiting fetchSearch()');
        return {
            type: 'equals',
            attribute: this.idName,
            value: value,
            data: {
                type: type,
                idValue: value,
                nameValue: nameValue,
            }
        };
    }

    /** @inheritDoc */
    getSearchType() {
		logger.info('>>> Entering getSearchType()');
		logger.info('<<< Exiting getSearchType()');
        return this.getSearchParamsData().type ??
            this.searchParams?.typeFront ??
            this.searchParams?.type;
    }

    protected quickView() {
		logger.info('>>> Entering quickView()');
        const id = this.model.get(this.idName);

		logger.debug(`quickView(): id → ${id}`);
        if (!id) {
            return;
        }

        const entityType = this.foreignScope;

        const helper = new RecordModal();

        helper.showDetail(this, {
            id: id,
            entityType: entityType,
        });
		logger.info('<<< Exiting quickView()');
    }

    protected getCreateAttributesProvider(): () => Promise<Record<string, unknown>> {
        return () => {
            const attributes = this.getCreateAttributes() ?? {};
			logger.debug(`getCreateAttributesProvider(): attributes → ${attributes}`);

            if (!this.panelDefs.createHandler) {
                return Promise.resolve(attributes);
            }

            return new Promise(async resolve => {
                const handler = this.panelDefs.createHandler;

                const Handler = await Espo.loader.requirePromise<new (...args: any[]) => CreateRelatedHandler>(handler);
                const handlerInstance = new Handler(this.getHelper());

                const additionalAttributes = await handlerInstance.getAttributes(this.model, this.name);

                resolve({
                    ...attributes,
                    ...additionalAttributes,
                });
            });
        };
    }
    protected async actionSelect() {
		logger.info('>>> Entering actionSelect()');
        const viewName = this.panelDefs.selectModalView ||
            this.getMetadata().get(`clientDefs.${this.foreignScope}.modalViews.select`) ||
            this.selectRecordsView;

        const mandatorySelectAttributeList = this.getMandatorySelectAttributeList();
		logger.debug(`actionSelect(): mandatorySelectAttributeList → ${mandatorySelectAttributeList}`);

        const createButton = this.isEditMode() && (!this.createDisabled || this.forceCreateButton);
		logger.debug(`actionSelect(): createButton → ${createButton}`);

        const createAttributesProvider = createButton ?
            this.getCreateAttributesProvider() : null;

        Ui.notifyWait();

        const filters = await this._getSelectFilters();
		logger.debug(`actionSelect(): filters → ${filters}`);

        const orderBy = filters.orderBy || this.panelDefs.selectOrderBy;
        const orderDirection = filters.orderBy ? filters.order : this.panelDefs.selectOrderDirection;

        const options = {
            entityType: this.foreignScope,
            createButton: createButton,
            filters: filters.advanced,
            boolFilterList: filters.bool,
            primaryFilterName: filters.primary,
            mandatorySelectAttributeList: mandatorySelectAttributeList,
            forceSelectAllAttributes: this.forceSelectAllAttributes,
            filterList: this.getSelectFilterList(),
            createAttributesProvider: createAttributesProvider,
            layoutName: this.panelDefs.selectLayout,
            orderBy: orderBy,
            orderDirection: orderDirection,
            onSelect: (models: Model[]) => {
                this.select(models[0]);
            },
        };

        const view = await this.createView('modal', viewName, options);
		logger.debug(`actionSelect(): view → ${view}`);

        await view.render();

        Ui.notify();
		logger.info('<<< Exiting actionSelect()');
    }

    private _applyAdditionalFilter(advanced: Record<string, any>) {
		logger.info(`>>> Entering _applyAdditionalFilter(advanced=${advanced})`);
        const foreignLink = this.model.getLinkParam(this.name, 'foreign');

		logger.debug(`_applyAdditionalFilter(advanced=${advanced}): foreignLink → ${foreignLink}`);
        if (!foreignLink) {
            return;
        }

        if (advanced[foreignLink]) {
            return;
        }

        const linkType = this.model.getLinkParam(this.name, 'type');
		logger.debug(`_applyAdditionalFilter(advanced=${advanced}): linkType → ${linkType}`);
        const foreignLinkType = this.getMetadata()
            .get(['entityDefs', this.foreignScope, 'links', foreignLink, 'type']);
        const foreignFieldType = this.getMetadata()
            .get(['entityDefs', this.foreignScope, 'fields', foreignLink, 'type']);

		logger.debug(`_applyAdditionalFilter(advanced=${advanced}): foreignLinkType → ${foreignLinkType}`);
		logger.debug(`_applyAdditionalFilter(advanced=${advanced}): foreignFieldType → ${foreignFieldType}`);
        if (!foreignFieldType) {
            return;
        }

        const isOneToOne =
            (linkType === 'hasOne' || foreignLinkType === 'hasOne') &&
            ['link', 'linkOne'].includes(foreignFieldType);

        if (!isOneToOne) {
            return;
        }

        advanced[foreignLink] = {
            type: 'isNull',
            attribute: foreignLink + 'Id',
            data: {
                type: 'isEmpty',
            },
        };
		logger.info(`<<< Exiting _applyAdditionalFilter(advanced=${advanced})`);
    }

    private _getSelectFilters(): Promise<SelectFilters> {
		logger.info('>>> Entering _getSelectFilters()');
        const handler = this.panelDefs.selectHandler;

        const localBoolFilterList = this.getSelectBoolFilterList();
		logger.debug(`_getSelectFilters(): localBoolFilterList → ${localBoolFilterList}`);

        if (!handler || this.isSearchMode()) {
            const boolFilterList = (localBoolFilterList || this.panelDefs.selectBoolFilterList) ?
                [
                    ...(localBoolFilterList || []),
                    ...(this.panelDefs.selectBoolFilterList || []),
                ] :
                undefined;

            const advanced = {
                ...(this.getSelectFilters() ?? {}),
                ...(!this.isSearchMode() ? this._getCascadingFilters() : {}),
            };

            this._applyAdditionalFilter(advanced);

            return Promise.resolve({
                primary: this.getSelectPrimaryFilterName() ?? this.panelDefs.selectPrimaryFilterName,
                bool: boolFilterList,
                advanced: advanced,
            });
        }

        return new Promise(async resolve => {
            const Handler = await Espo.loader.requirePromise<new (...args: any[]) => SelectRelatedHandler>(handler);

            const filters = await new Handler(this.getHelper()).getFilters(this.model);

            const advanced = {
                ...(this.getSelectFilters() ?? {}),
                ...(filters.advanced ?? {}),
                ...this._getCascadingFilters(),
            };

            const primaryFilter = this.getSelectPrimaryFilterName() || filters.primary ||
                this.panelDefs.selectPrimaryFilterName;

            const boolFilterList = (localBoolFilterList || filters.bool || this.panelDefs.selectBoolFilterList) ?
                [
                    ...(localBoolFilterList || []),
                    ...(filters.bool || []),
                    ...(this.panelDefs.selectBoolFilterList || []),
                ] :
                undefined;

            this._applyAdditionalFilter(advanced);

            const orderBy = filters.orderBy;
            const order = orderBy ? filters.order : undefined;

            resolve({
                bool: boolFilterList,
                primary: primaryFilter,
                advanced: advanced,
                orderBy: orderBy,
                order: order,
            });
        });
    }

    private _createCascadeLinksHelper(): CascadeLinksHelper | null {
		logger.info('>>> Entering _createCascadeLinksHelper()');
        const items = this.options.cascadingLogic?.items ?? [];

        if (!items.length) {
            return null;
        }

        if (!this.foreignScope) {
            return null;
        }

		logger.info('<<< Exiting _createCascadeLinksHelper()');
        return new CascadeLinksHelper({
            model: this.model,
            foreignEntityType: this.foreignScope,
            items: items,
        });
    }

    private _getCascadingFilters(): Record<string, AdvancedFilter> {
		logger.info('>>> Entering _getCascadingFilters()');
		logger.info('<<< Exiting _getCascadingFilters()');
        return this._createCascadeLinksHelper()?.prepareFilters() ?? {};
    }

    private _getCascadingCreateAttributes(): Record<string, unknown> {
		logger.info('>>> Entering _getCascadingCreateAttributes()');
		logger.info('<<< Exiting _getCascadingCreateAttributes()');
        return this._createCascadeLinksHelper()?.prepareCreateAttributes() ?? {};
    }

    private async actionSelectOneOf() {
		logger.info('>>> Entering actionSelectOneOf()');
        Espo.Ui.notifyWait();

        const viewName = this.getMetadata().get(['clientDefs', this.foreignScope, 'modalViews', 'select']) ||
            this.selectRecordsView;

        const view = await this.createView('dialog', viewName, {
            scope: this.foreignScope,
            createButton: false,
            filters: this.getSelectFilters(),
            boolFilterList: this.getSelectBoolFilterList(),
            primaryFilterName: this.getSelectPrimaryFilterName(),
            multiple: true,
            layoutName: this.panelDefs.selectLayout,
        });

		logger.debug(`actionSelectOneOf(): viewName → ${viewName}`);
        this.listenToOnce(view, 'select', models => {
            this.clearView('dialog');

            if (Object.prototype.toString.call(models) !== '[object Array]') {
                models = [models];
            }

            this.selectOneOf(models);
        });

        view.render().then(() => {});

        Espo.Ui.notify(false);
		logger.info('<<< Exiting actionSelectOneOf()');
    }

    /**
     * Get an empty autocomplete result.
     */
    protected getOnEmptyAutocomplete(): Promise<[{name: string | null, id: string} & Record<string, any>]> | null {
		logger.info('>>> Entering getOnEmptyAutocomplete()');
		logger.info('<<< Exiting getOnEmptyAutocomplete()');
        return null;
    }

    protected async actionCreateLink() {
		logger.info('>>> Entering actionCreateLink()');
        const helper = new RecordModal();

		logger.debug(`actionCreateLink(): helper → ${helper}`);
        const attributes = await this.getCreateAttributesProvider()();
		logger.info('<<< Exiting actionCreateLink()');

        await helper.showCreate(this, {
            entityType: this.foreignScope,
            fullFormDisabled: true,
            attributes: attributes,
            afterSave: (model: Model) => this.select(model),
        });
    }

    /**
     * @since 8.0.4
     */
    private selectOneOf(models: Model[]) {
		logger.info(`>>> Entering selectOneOf(models=${models})`);
        models.forEach(model => {
            this.addLinkOneOf(model.id as string, model.get(this.foreignNameAttribute));
        });
		logger.info(`<<< Exiting selectOneOf(models=${models})`);
    }
}

export default LinkFieldView;
