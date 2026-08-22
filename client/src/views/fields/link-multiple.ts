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

import BaseFieldView, {BaseOptions, BaseParams, BaseViewSchema, FieldValidator} from 'views/fields/base';
import RecordModal from 'helpers/record-modal';
import Autocomplete from 'ui/autocomplete';
import CascadeLinksHelper from 'helpers/field/cascade-links';
import {AdvancedFilter} from 'search-manager';
import Model from 'model';
import {AjaxPromise} from 'util/ajax';
import Ajax from 'ajax';
import Ui from 'ui';
import {SelectRelatedHandler} from 'contracts/relation';
import CreateRelatedHandler from 'handlers/create-related';
const logger = console;


interface LinkMultipleParams extends BaseParams{
    /**
     * Required.
     */
    required?: boolean;
    /**
     * Autocomplete on empty input.
     */
    autocompleteOnEmpty?: boolean;
    /**
     * Sortable
     */
    sortable?: boolean;
    /**
     * Show 'Create' button.
     */
    createButton?: boolean;
    /**
     * A max number of items.
     */
    maxCount?: number;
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
export interface LinkMultipleOptions extends BaseOptions {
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
 * A link-multiple field (for has-many relations).
 *
 */
class LinkMultipleFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends LinkMultipleOptions = LinkMultipleOptions,
    P extends LinkMultipleParams = LinkMultipleParams,
> extends BaseFieldView<S, O, P> {

    readonly type: string = 'linkMultiple'

    protected listTemplate = 'fields/link-multiple/list'
    protected detailTemplate = 'fields/link-multiple/detail'
    protected editTemplate = 'fields/link-multiple/edit'
    protected searchTemplate = 'fields/link-multiple/search'

    // noinspection JSUnusedGlobalSymbols
    protected listLinkTemplateContent = `
        {{#if value}}
            <a
                href="#{{scope}}/view/{{model.id}}"
                class="link"
                data-id="{{model.id}}"
            >{{{value}}}</a>
        {{/if}}
    `

    protected validations: (FieldValidator | string)[] = [
        'required',
        'maxCount',
    ]

    /**
     * A name-hash attribute name.
     */
    protected nameHashName: string

    /**
     * A IDs attribute name.
     */
    protected idsName: string

    protected nameHash: Record<string, string> | null = null

    protected ids: string[] | null = null

    /**
     * A foreign entity type.
     */
    protected foreignScope: string

    /**
     * Autocomplete disabled.
     */
    protected autocompleteDisabled: boolean = false

    /**
     * A select-record view.
     */
    protected selectRecordsView: string = 'views/modals/select-records'

    /**
     * Create disabled.
     */
    protected createDisabled: boolean = false

    /**
     * Force create button even is disabled in clientDefs > relationshipPanels.
     */
    protected forceCreateButton: boolean = false

    /**
     * To display the create button.
     */
    protected createButton: boolean = false

    protected sortable: boolean = false

    /**
     * A search type list.
     */
    protected searchTypeList: string[] = [
        'anyOf',
        'isEmpty',
        'isNotEmpty',
        'noneOf',
        'allOf',
    ]

    /**
     * A primary filter list that will be available when selecting a record.
     */
    protected selectFilterList: string[] | null = null

    /**
     * A select bool filter list.
     */
    protected selectBoolFilterList: string[] | null= null

    /**
     * A select primary filter.
     */
    protected selectPrimaryFilterName: string | null = null

    /**
     * An autocomplete max record number.
     */
    protected autocompleteMaxCount: number | null = null

    /**
     * Trigger autocomplete on empty input.
     */
    protected autocompleteOnEmpty: boolean = false

    /**
     * Select all attributes.
     */
    protected forceSelectAllAttributes: boolean= false

    protected iconHtml: string = ''

    /**
     * A link element class name. Applicable in the detail mode.
     *
     * @protected
     * @since 9.1.6
     */
    protected linkClass: string

    /**
     * Panel definitions.
     */
    protected panelDefs: Record<string, any>

    protected mandatorySelectAttributeList: string[] | null = null

    protected data() {
		logger.debug('>>> Entering data()');
        const ids = this.model.get(this.idsName);
        const createButton = this.createButton && (!this.createDisabled || this.forceCreateButton);

		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            idValues: this.model.get(this.idsName),
            idValuesString: ids ? ids.join(',') : '',
            nameHash: this.model.get(this.nameHashName),
            foreignScope: this.foreignScope,
            valueIsSet: this.model.has(this.idsName),
            createButton: createButton,
        };
    }

    /**
     * Get advanced filters (field filters) to be applied when select a record.
     * Can be extended.
     */
    protected getSelectFilters(): Record<string, AdvancedFilter> | null {
		logger.debug('>>> Entering getSelectFilters()');
        return null;
    }

    /**
     * Get a select bool filter list. Applied when select a record.
     * Can be extended.
     */
    protected getSelectBoolFilterList(): string[] | null {
		logger.debug('>>> Entering getSelectBoolFilterList()');
		logger.debug('<<< Exiting getSelectBoolFilterList()');
        return this.selectBoolFilterList;
    }

    /**
     * Get a select primary filter. Applied when select a record.
     * Can be extended.
     */
    protected getSelectPrimaryFilterName(): string | null {
		logger.debug('>>> Entering getSelectPrimaryFilterName()');
		logger.debug('<<< Exiting getSelectPrimaryFilterName()');
        return this.selectPrimaryFilterName;
    }

    /**
     * Get a primary filter list that will be available when selecting a record.
     * Can be extended.
     */
    protected getSelectFilterList(): string[] | null {
		logger.debug('>>> Entering getSelectFilterList()');
		logger.debug('<<< Exiting getSelectFilterList()');
        return this.selectFilterList;
    }

    /**
     * Attributes to pass to a model when creating a new record.
     * Can be extended.
     */
    protected getCreateAttributes(): Record<string, unknown> | null {
		logger.debug('>>> Entering getCreateAttributes()');
        const attributeMap: Record<string, string> = this.panelDefs.createAttributeMap ?? {};

        const attributes: Record<string, unknown> = {};

        Object.keys(attributeMap).forEach(attr => attributes[attributeMap[attr]] = this.model.get(attr));

		logger.debug('<<< Exiting getCreateAttributes()');
        return {
            ...attributes,
            ...this._getCascadingCreateAttributes(),
        };
    }

    protected setup() {
		logger.debug('>>> Entering setup()');
        this.addHandler('auxclick', 'a[href]:not([role="button"])', (e, target) => {
            this.onAuxClickLink(e as MouseEvent, target);
        });

        this.nameHashName = this.name + 'Names';
        this.idsName = this.name + 'Ids';

        this.foreignScope =
            this.options.foreignScope ||
            this.foreignScope ||
            this.params.entity ||
            this.model.getFieldParam(this.name, 'entity') ||
            this.model.getLinkParam(this.name, 'entity');
			logger.debug(`setup(): this.nameHashName → ${this.nameHashName}`);
			logger.debug(`setup(): this.idsName → ${this.idsName}`);

        if ('createDisabled' in this.options) {
            this.createDisabled = this.options.createDisabled as boolean;
        }

		logger.debug(`setup(): this.createDisabled → ${this.createDisabled}`);
        if (this.isSearchMode()) {
            const nameHash = this.getSearchParamsData().nameHash ?? this.searchParams?.nameHash ?? {};
            const idList = this.getSearchParamsData().idList ?? this.searchParams?.value ?? [];

			logger.debug(`setup(): idList → ${idList}`);
            this.nameHash = Espo.Utils.clone(nameHash);
            this.ids = Espo.Utils.clone(idList);
        } else {
            this.copyValuesFromModel();
        }

        this.listenTo(this.model, 'change:' + this.idsName, () => {
            this.copyValuesFromModel();
        });

        this.sortable = this.sortable || this.params.sortable || false;

		logger.debug(`setup(): this.sortable → ${this.sortable}`);
        this.iconHtml = this.getHelper().getScopeColorIconHtml(this.foreignScope);

        if (!this.isListMode()) {
            this.addActionHandler('selectLink', () => this.actionSelect());
            this.addActionHandler('clearLink', (_, target) => this.actionDeleteLink(target.dataset.id as string));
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
			logger.debug(`setup(): this.panelDefs → ${this.panelDefs}`);
        }
    }

    private actionDeleteLink(id: string) {
		logger.debug(`>>> Entering actionDeleteLink(id=${id})`);
        this.deleteLink(id);

        // noinspection JSUnresolvedReference
        this.$element?.get(0)?.focus({preventScroll: true});

        // Timeout prevents autocomplete from disappearing.
        setTimeout(() => {
            // noinspection JSUnresolvedReference
            this.$element?.get(0)?.focus({preventScroll: true});
        }, 140);
		logger.debug(`<<< Exiting actionDeleteLink(id=${id})`);
    }

    /**
     * Copy values from a model to view properties.
     */
    private copyValuesFromModel() {
		logger.debug('>>> Entering copyValuesFromModel()');
        this.ids = Espo.Utils.clone(this.model.get(this.idsName) ?? []);
        this.nameHash = Espo.Utils.clone(this.model.get(this.nameHashName) || {});
		logger.debug(`copyValuesFromModel(): ids → ${ids}`);
    }

    /**
     * Handle a search type.
     *
     * @param type A type.
     */
    protected handleSearchType(type: string) {
		logger.debug(`>>> Entering handleSearchType(type=${type})`);
        if (['anyOf', 'noneOf', 'allOf'].includes(type)) {
            this.$el.find('div.link-group-container').removeClass('hidden');
        } else {
            this.$el.find('div.link-group-container').addClass('hidden');
			logger.debug(`<<< Exiting handleSearchType(type=${type})`);
        }
    }

    protected setupSearch() {
		logger.debug('>>> Entering setupSearch()');
        this.addHandler('change', 'select.search-type', (_, target) => {
            this.handleSearchType((target as HTMLSelectElement).value);
        });
		logger.debug('<<< Exiting setupSearch()');
    }

    /**
     * Get an autocomplete max record number. Can be extended.
     */
    protected getAutocompleteMaxCount(): number {
        if (this.autocompleteMaxCount) {
			logger.debug('>>> Entering getAutocompleteMaxCount()');
		logger.debug('<<< Exiting getAutocompleteMaxCount()');
            return this.autocompleteMaxCount;
        }

        return this.getConfig().get('recordsPerPage');
    }

    // noinspection JSUnusedLocalSymbols
    /**
     * Compose an autocomplete URL. Can be extended.
     *
     * @param q query.
     */
    protected getAutocompleteUrl(q: string): string | Promise<string> {
        // noinspection BadExpressionStatementJS
        q;

        let url = this.foreignScope + '?&maxSize=' + this.getAutocompleteMaxCount();
		logger.debug(`getAutocompleteUrl(q=${q}): url → ${url}`);

        if (!this.forceSelectAllAttributes) {
			logger.debug(`>>> Entering getAutocompleteUrl(q=${q})`);
            const mandatorySelectAttributeList = this.mandatorySelectAttributeList ??
                this.panelDefs.selectMandatoryAttributeList;

            let select = ['id', 'name'];

            if (mandatorySelectAttributeList) {
                select = select.concat(mandatorySelectAttributeList);
				logger.debug(`>>> Entering select(models=${models})`);
				logger.debug(`<<< Exiting select(models=${models})`);
            }

			logger.debug(`<<< Exiting getAutocompleteUrl(q=${q})`);
            url += '&select=' + select.join(',')
        }

        const notSelectedFilter = this.ids && this.ids.length ?
            {
                // Prefix to prevent conflict when the 'id' field is in filters.
                _id: {
                    type: 'notIn',
                    attribute: 'id',
                    value: this.ids,
                }
            } :
            {};

        return new Promise(async resolve => {
            const filters = await this._getSelectFilters();

            if (filters.bool) {
				logger.debug(`getAutocompleteUrl(q=${q}): filters → ${filters}`);
                url += '&' + $.param({boolFilterList: filters.bool});
            }

            if (filters.primary) {
                url += '&' + $.param({primaryFilter: filters.primary});
            }

            const advanced = {
                ...notSelectedFilter,
                ...(filters.advanced ?? {}),
            };

            if (Object.keys(advanced).length) {
                url += '&' + $.param({where: advanced});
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
		logger.debug('>>> Entering afterRender()');
        if (this.isEditMode() || this.isSearchMode()) {
            this.$element = this.$el.find('input.main-element');

            if (!this.autocompleteDisabled) {
                let lastAjaxPromise: AjaxPromise;

                const autocomplete = new Autocomplete(this.$element?.get(0) as HTMLInputElement, {
                    focusOnSelect: true,
                    handleFocusMode: 3,
                    autoSelectFirst: true,
                    triggerSelectOnValidInput: false,
                    forceHide: true,
                    onSelect: (item: any) => {
                        this.getModelFactory().create(this.foreignScope, (model: Model) => {
                            model.setMultiple(item.attributes);

                            this.select([model])

                            this.$element?.val('');
                            this.$element?.trigger('focus');
                        });
                    },
                    lookupFunction: async (query: string) => {
                        if (!this.autocompleteOnEmpty && query.length === 0) {
                            const onEmptyPromise = this.getOnEmptyAutocomplete();
							logger.debug(`afterRender(): onEmptyPromise → ${onEmptyPromise}`);

                            if (onEmptyPromise) {
                                const list = await onEmptyPromise;

                                return this._transformAutocompleteResult({list: list});
                            }

                            return [];
                        }

                        const url = await this.getAutocompleteUrl(query);
						logger.debug(`afterRender(): url → ${url}`);

                        if (lastAjaxPromise && lastAjaxPromise.getReadyState() < 4) {
                            lastAjaxPromise.abort();
                        }

                        lastAjaxPromise = Ajax.getRequest(url, {q: query});

                        const response: {list: Record<string, unknown>[]} = await lastAjaxPromise;

                        return response.list.map(item => ({
                            value: item.name,
                            attributes: item,
                        }));
                    },
                });

				logger.debug(`afterRender(): autocomplete → ${autocomplete}`);
                this.once('render remove', () => autocomplete.dispose());
            }

            this.renderLinks();

            if (this.isEditMode() && this.sortable) {
                // noinspection JSUnresolvedReference
                this.$el.find('.link-container').sortable({
                    stop: () => {
                        this.fetchFromDom();
                        this.trigger('change');
                    },
                });
            }

            if (this.isSearchMode()) {
                const type = this.$el.find('select.search-type').val();
				logger.debug(`afterRender(): type → ${type}`);

                this.handleSearchType(type);

                this.$el.find('select.search-type').on('change', () => {
                    this.trigger('change');
                });
				logger.debug('<<< Exiting afterRender()');
            }
        }
    }

    /**
     * Render items.
     *
     * @protected
     */
    renderLinks() {
		logger.debug('>>> Entering renderLinks()');
        (this.ids ?? []).forEach(id => {
            this.addLinkHtml(id, this.nameHash?.[id]);
        });
		logger.debug('<<< Exiting renderLinks()');
    }

    /**
     * Delete an item.
     *
     * @param id An ID.
     */
    protected deleteLink(id: string) {
		logger.debug(`>>> Entering deleteLink(id=${id})`);
        if (!this.nameHash) {
            throw new Error("No nameHash.");
        }

        this.trigger('delete-link', id);
        this.trigger(`delete-link:${id}`);

        this.deleteLinkHtml(id);

        const ids = this.ids as string[];

        const index = ids.indexOf(id);

        if (index > -1) {
            ids.splice(index, 1);
        }

        delete this.nameHash[id];

        this.afterDeleteLink(id);
        this.trigger('change');
		logger.debug(`<<< Exiting deleteLink(id=${id})`);
    }

    /**
     * Add an item.
     *
     * @param id An ID.
     * @param name A name.
     */
    protected addLink(id: string, name: string) {
		logger.debug(`>>> Entering addLink(id=${id},name=${name})`);
        if (!this.ids || !this.nameHash) {
            throw new Error("No ids or nameHash.");
        }

        if (!this.ids.includes(id)) {
            this.ids.push(id);

            this.nameHash[id] = name;

            this.addLinkHtml(id, name);
            this.afterAddLink(id);

            this.trigger('add-link', id);
            this.trigger('add-link:' + id);
        }

        this.trigger('change');
		logger.debug(`<<< Exiting addLink(id=${id},name=${name})`);
    }

    /**
     * @param id An ID.
     */
    protected afterDeleteLink(id: string) {
		logger.debug(`>>> Entering afterDeleteLink(id=${id})`);
        // noinspection BadExpressionStatementJS
        id;
		logger.debug(`<<< Exiting afterDeleteLink(id=${id})`);
    }

    /**
     * @param id An ID.
     */
    protected afterAddLink(id: string) {
		logger.debug(`>>> Entering afterAddLink(id=${id})`);
        // noinspection BadExpressionStatementJS
        id;
		logger.debug(`<<< Exiting afterAddLink(id=${id})`);
    }

    /**
     * @param id An ID.
     */
    protected deleteLinkHtml(id: string) {
		logger.debug(`>>> Entering deleteLinkHtml(id=${id})`);
        this.$el.find(`.link-${id}`).remove();
		logger.debug(`<<< Exiting deleteLinkHtml(id=${id})`);
    }

    /**
     * Add an item for edit mode.
     *
     * @param id An ID.
     * @param name A name.
     * @internal
     */
    protected addLinkHtml(id: string, name?: string): JQuery | null {
		logger.debug(`>>> Entering addLinkHtml(id=${id},name=${name})`);
        // Beware of XSS.

        name = name ?? id;

		logger.debug(`addLinkHtml(id=${id},name=${name}): name → ${name}`);
        const $container = this.$el.find('.link-container');

        const itemElement = this.prepareEditItemElement(id, name);
		logger.debug(`addLinkHtml(id=${id},name=${name}): itemElement → ${itemElement}`);

        $container.append(itemElement);

		logger.debug(`<<< Exiting addLinkHtml(id=${id},name=${name})`);
        return $(itemElement);
    }

    /**
     * @param id An ID.
     * @param name A name.
     * @return {HTMLElement}
     */
    protected prepareEditItemElement(id: string, name: string): HTMLElement {
        const item = document.createElement('div');
		logger.debug(`prepareEditItemElement(id=${id},name=${name}): item → ${item}`);
        item.classList.add('link-' + id);
        item.classList.add('list-group-item');
        item.dataset.id = id;

        item.append(
            (() => {
				logger.debug(`>>> Entering prepareEditItemElement(id=${id},name=${name})`);
                const a = document.createElement('a');
                a.role = 'button';
				logger.debug(`prepareEditItemElement(id=${id},name=${name}): a → ${a}`);
				logger.debug(`prepareEditItemElement(id=${id},name=${name}): a.role → ${a.role}`);
                a.tabIndex = 0;
				logger.debug(`prepareEditItemElement(id=${id},name=${name}): a.tabIndex → ${a.tabIndex}`);
                a.classList.add('pull-right');
                a.dataset.id = id;
                a.dataset.action = 'clearLink';
                a.append(
                    (() => {
                        const span = document.createElement('span');
                        span.classList.add('fas', 'fa-times');

                        return span;
                    })(),
                );

				logger.debug(`<<< Exiting prepareEditItemElement(id=${id},name=${name})`);
                return a;
            })()
        );

        item.append(
            (() => {
                const span = document.createElement('span');
				logger.debug(`prepareEditItemElement(id=${id},name=${name}): span → ${span}`);
                span.classList.add('text');
                span.textContent = name;
				logger.debug(`prepareEditItemElement(id=${id},name=${name}): span.textContent → ${span.textContent}`);

                return span;
            })()
        );

        return item;
    }

    /**
     * @param id An ID.
     */
    getIconHtml(id: string): string {
		logger.debug(`>>> Entering getIconHtml(id=${id})`);
        // noinspection BadExpressionStatementJS
        id;

		logger.debug(`<<< Exiting getIconHtml(id=${id})`);
        return this.iconHtml;
    }

    /**
     * Get an item HTML for detail mode.
     *
     * @param id An ID.
     * @param name A name.
     */
    getDetailLinkHtml(id: string, name?: string): string {
        // Do not use the `html` method to avoid XSS.

        name = name ?? this.nameHash?.[id] ?? id;

        if (!name && id) {
			logger.debug(`>>> Entering getDetailLinkHtml(id=${id},name=${name})`);
			logger.debug(`<<< Exiting getDetailLinkHtml(id=${id},name=${name})`);
            name = this.translate(this.foreignScope, 'scopeNames');
        }

		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): name → ${name}`);
        const iconHtml = this.isDetailMode() ?
            this.getIconHtml(id) : '';
			logger.debug(`getDetailLinkHtml(id=${id},name=${name}): iconHtml → ${iconHtml}`);

        const $a = $('<a>')
            .attr('href', this.getUrl(id))
            .attr('data-id', id)
            .text(name);

        if (this.mode === this.MODE_LIST) {
            $a.addClass('text-default');
        } else {
            $a.addClass(this.linkClass ?? 'text-record');
        }

        if (iconHtml) {
            $a.prepend(iconHtml)
        }

        return $a.get(0)?.outerHTML as string;
    }

    /**
     * @param id An ID.
     */
    protected getUrl(id: string): string {
		logger.debug(`>>> Entering getUrl(id=${id})`);
		logger.debug(`<<< Exiting getUrl(id=${id})`);
        return `#${this.foreignScope}/view/${id}`;
    }

    protected getValueForDisplay(): string | null {
        if (!this.isDetailMode() && !this.isListMode()) {
			logger.debug('>>> Entering getValueForDisplay()');
			logger.debug('<<< Exiting getValueForDisplay()');
            return null;
        }

        if (this.mode === this.MODE_LIST_LINK) {
            const div = document.createElement('div');
			logger.debug(`getValueForDisplay(): div → ${div}`);

            (this.ids ?? []).forEach(id => {
                const itemDiv = document.createElement('div');
				logger.debug(`getValueForDisplay(): itemDiv → ${itemDiv}`);
                itemDiv.classList.add('link-multiple-item');
                itemDiv.textContent = this.nameHash?.[id] ?? id;
				logger.debug(`getValueForDisplay(): itemDiv.textContent → ${itemDiv.textContent}`);

                div.append(itemDiv);
            });

            return div.outerHTML;
        }

        const itemList: string[] = [];

        (this.ids ?? []).forEach(id => {
            itemList.push(this.getDetailLinkHtml(id));
        });

        if (!itemList.length) {
            return null;
        }

        return itemList
            .map(item => $('<div>')
                .addClass('link-multiple-item')
                .html(item)
                .wrap('<div />').parent().html()
            )
            .join('');
    }

    /** @inheritDoc */
    validateRequired() {
		logger.debug('>>> Entering validateRequired()');
        if (!this.isRequired()) {
            return false;
        }

        const idList = this.model.get(this.idsName) || [];
		logger.debug(`validateRequired(): idList → ${idList}`);

        if (idList.length === 0) {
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
    validateMaxCount() {
		logger.debug('>>> Entering validateMaxCount()');
        const maxCount = this.params.maxCount;

        if (!maxCount) {
            return false;
        }

        const idList = this.model.get(this.idsName) || [];
		logger.debug(`validateMaxCount(): idList → ${idList}`);

        if (idList.length === 0) {
            return false;
        }

        if (idList.length <= maxCount) {
            return false;
        }

        const msg = this.translate('fieldExceedsMaxCount', 'messages')
            .replace('{field}', this.getLabelText())
            .replace('{maxCount}', maxCount.toString());

		logger.debug(`validateMaxCount(): msg → ${msg}`);
        this.showValidationMessage(msg);

		logger.debug('<<< Exiting validateMaxCount()');
        return true;
    }

    fetch(): Record<string, unknown> {
		logger.debug('>>> Entering fetch()');
		const _start_fetch = Date.now();
		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        const data: Record<string, any> = {};

        data[this.idsName] = Espo.Utils.clone(this.ids);
        data[this.nameHashName] = Espo.Utils.clone(this.nameHash);

		logger.debug('<<< Exiting fetch()');
        return data;
    }

    protected fetchFromDom() {
		logger.debug('>>> Entering fetchFromDom()');
        this.ids = [];

        const items = this.element.querySelectorAll<HTMLElement>('.link-container > *');
		logger.debug(`fetchFromDom(): items → ${items}`);
		logger.debug(`fetchFromDom(): this.ids → ${this.ids}`);

        for (const item of items) {
            const id = item.dataset.id;
			logger.debug(`fetchFromDom(): id → ${id}`);

            if (!id) {
                return;
            }

            this.ids.push(id);
        }
		logger.debug('<<< Exiting fetchFromDom()');
    }

    fetchSearch():  Record<string, unknown> | null  {
        const type = this.$el.find('select.search-type').val();
		logger.debug(`fetchSearch(): type → ${type}`);
        const idList = this.ids ?? [];

        if (['anyOf', 'allOf', 'noneOf'].includes(type) && !idList.length) {
			logger.debug('>>> Entering fetchSearch()');
            return {
                type: 'isNotNull',
                attribute: 'id',
                data: {
                    type: type,
                },
            };
        }

        let data: any;

        if (type === 'anyOf') {
            data = {
                type: 'linkedWith',
                value: idList,
                data: {
                    type: type,
                    nameHash: this.nameHash,
                },
            };

            return data;
        }

        if (type === 'allOf') {
            data = {
                type: 'linkedWithAll',
                value: idList,
                data: {
                    type: type,
                    nameHash: this.nameHash,
                },
            };

            if (!idList.length) {
                data.value = null;
				logger.debug(`fetchSearch(): data.value → ${data.value}`);
            }

            return data;
        }

        if (type === 'noneOf') {
            data = {
                type: 'notLinkedWith',
                value: idList,
                data: {
                    type: type,
                    nameHash: this.nameHash,
                },
            };

            return data;
        }

        if (type === 'isEmpty') {
            data = {
                type: 'isNotLinked',
                data: {
                    type: type,
                },
            };

            return data;
        }

        if (type === 'isNotEmpty') {
            data = {
                type: 'isLinked',
                data: {
                    type: type,
                },
            };

            return data;
        }

        return null;
    }

    protected getSearchType() {
		logger.debug('>>> Entering getSearchType()');
		logger.debug('<<< Exiting getSearchType()');
        return this.getSearchParamsData().type ??
            this.searchParams?.typeFront ??
            this.searchParams?.type ??
            'anyOf';
    }

    protected quickView(id: string) {
		logger.debug(`>>> Entering quickView(id=${id})`);
        const entityType = this.foreignScope;

		logger.debug(`<<< Exiting quickView(id=${id})`);
        const helper = new RecordModal();

        helper.showDetail(this, {
            id: id,
            entityType: entityType,
        });
    }

    protected async actionSelect() {
		logger.debug('>>> Entering actionSelect()');
        Ui.notifyWait();

        const viewName = this.panelDefs.selectModalView ??
            this.getMetadata().get(`clientDefs.${this.foreignScope}.modalViews.select`) ??
            this.selectRecordsView;

        const mandatorySelectAttributeList = this.mandatorySelectAttributeList ||
            this.panelDefs.selectMandatoryAttributeList;

        const createButton = this.isEditMode() &&
            (!this.createDisabled && !this.panelDefs.createDisabled || this.forceCreateButton);

		logger.debug(`actionSelect(): createButton → ${createButton}`);
        const createAttributesProvider = createButton ?
            this.getCreateAttributesProvider() :
            null;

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
            filterList: this.getSelectFilterList(),
            multiple: true,
            mandatorySelectAttributeList: mandatorySelectAttributeList,
            forceSelectAllAttributes: this.forceSelectAllAttributes,
            createAttributesProvider: createAttributesProvider,
            layoutName: this.panelDefs.selectLayout,
            orderBy: orderBy,
            orderDirection: orderDirection,
            onSelect: (models: Model[]) => {
                this.select(models);
            },
        };

        const view = await this.createView('modal', viewName, options);
		logger.debug(`actionSelect(): view → ${view}`);

        await view.render();

        Ui.notify();
		logger.debug('<<< Exiting actionSelect()');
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

    /**
     * On records select.
     *
     * @since 8.0.4
     */
    protected select(models: Model[]) {
		logger.debug(`>>> Entering select(models=${models})`);
        models.forEach(model => {
            this.addLink(model.id as any, model.attributes.name);
        });
		logger.debug(`<<< Exiting select(models=${models})`);
    }

    private _getSelectFilters(): Promise<SelectFilters> {
        const handler = this.panelDefs.selectHandler;

        const localBoolFilterList = this.getSelectBoolFilterList();
		logger.debug(`_getSelectFilters(): localBoolFilterList → ${localBoolFilterList}`);

        if (!handler || this.isSearchMode()) {
			logger.debug('>>> Entering _getSelectFilters()');
            const boolFilterList = (localBoolFilterList || this.panelDefs.selectBoolFilterList) ?
                [
                    ...(localBoolFilterList ?? []),
                    ...(this.panelDefs.selectBoolFilterList ?? []),
                ] :
                undefined;

            const advanced = {
                ...(this.getSelectFilters() ?? {}),
                ...(!this.isSearchMode() ? this._getCascadingFilters() : {}),
            };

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
                ...(this.getSelectFilters() || {}),
                ...(filters.advanced || {}),
                ...this._getCascadingFilters(),
            };

            const primaryFilter = this.getSelectPrimaryFilterName() || filters.primary ||
                this.panelDefs.selectPrimaryFilterName;

            const boolFilterList =
                (localBoolFilterList || filters.bool || this.panelDefs.selectBoolFilterList) ?
                [
                    ...(localBoolFilterList ?? []),
                    ...(filters.bool ?? []),
                    ...(this.panelDefs.selectBoolFilterList ?? []),
                ] :
                undefined;

            resolve({
                bool: boolFilterList,
                primary: primaryFilter,
                advanced: advanced,
            });
        });
    }

    protected async actionCreateLink() {
		logger.debug('>>> Entering actionCreateLink()');
        const helper = new RecordModal();

		logger.debug(`actionCreateLink(): helper → ${helper}`);
        const attributes = await this.getCreateAttributesProvider()();
		logger.debug('<<< Exiting actionCreateLink()');

        await helper.showCreate(this, {
            entityType: this.foreignScope,
            fullFormDisabled: true,
            attributes: attributes,
            afterSave: (model: Model) => this.select([model]),
        });
    }

    protected _transformAutocompleteResult(response: {list: Record<string, any>[]}): Record<string, any>[] {
        const list: any = [];

        response.list.forEach(item => {
			logger.debug(`>>> Entering _transformAutocompleteResult(response=${response})`);
            list.push({
                id: item.id,
                name: item.name || item.id,
                data: item.id,
                value: item.name || item.id,
                attributes: item,
            });
        });

        return list;
    }

    /**
     * Get an empty autocomplete result.
     */
    protected getOnEmptyAutocomplete(): Promise<[{name: string | null, id: string} & Record<string, any>]> | null {
		logger.debug('>>> Entering getOnEmptyAutocomplete()');
		logger.debug('<<< Exiting getOnEmptyAutocomplete()');
        return null;
    }

    private _createCascadeLinksHelper(): CascadeLinksHelper | null {
        const items = this.options.cascadingLogic?.items ?? [];

        if (!items.length) {
			logger.debug('>>> Entering _createCascadeLinksHelper()');
			logger.debug('<<< Exiting _createCascadeLinksHelper()');
            return null;
        }

        if (!this.foreignScope) {
            return null;
        }

        return new CascadeLinksHelper({
            model: this.model,
            foreignEntityType: this.foreignScope,
            items: items,
        });
    }

    private _getCascadingFilters(): Record<string, AdvancedFilter> {
		logger.debug('>>> Entering _getCascadingFilters()');
		logger.debug('<<< Exiting _getCascadingFilters()');
        return this._createCascadeLinksHelper()?.prepareFilters() ?? {};
    }

    private _getCascadingCreateAttributes(): Record<string, any> {
		logger.debug('>>> Entering _getCascadingCreateAttributes()');
		logger.debug('<<< Exiting _getCascadingCreateAttributes()');
        return this._createCascadeLinksHelper()?.prepareCreateAttributes() ?? {};
    }

    private onAuxClickLink(e: MouseEvent, target: HTMLElement) {
		logger.debug(`>>> Entering onAuxClickLink(e=${e},target=${target})`);
        if (!this.isReadMode()) {
            return;
        }

        const isCombination = e.button === 1 && (e.ctrlKey || e.metaKey);
		logger.debug(`onAuxClickLink(e=${e},target=${target}): isCombination → ${isCombination}`);

        if (!isCombination) {
            return;
        }

        const id = target.dataset.id;
		logger.debug(`onAuxClickLink(e=${e},target=${target}): id → ${id}`);

        if (!id) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        this.quickView(id);
		logger.debug(`<<< Exiting onAuxClickLink(e=${e},target=${target})`);
    }
}

export default LinkMultipleFieldView;
