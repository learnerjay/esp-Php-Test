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

import View from 'view';
import StoredTextSearch from 'helpers/misc/stored-text-search';
import Autocomplete from 'ui/autocomplete';
import FilterView from 'views/search/filter';
import SearchManager, {AdvancedFilter} from 'search-manager';
import Utils from 'utils';
import Ui from 'ui';
import BaseFieldView from 'views/fields/base';
import SaveFiltersModalView from 'views/modals/save-filters';
import _ from 'underscore';
import type Model from 'model';
import type Collection from 'collection';
const logger = console;

interface BoolFilterDefs {
    name?: string;
    inPortalDisabled?: boolean;
    isPortalOnly?: boolean;
    aux?: boolean;
    accessDataList?: import('utils').AccessDefs[];
}

interface PresetFilter {
    name: string | null;
    label?: string;
    primary?: boolean;
    data?: any;
    style?: string;
}

type CreateFilterCallback = (view: import('views/search/filter').default) => void;

interface SearchViewOptions {
    isWide?: boolean;
    scope?: string;
    filtersLayoutName?: string;
    primaryFiltersDisabled?: boolean;
    searchManager: SearchManager;
    textFilterDisabled?: boolean;
    disableSavePreset?: boolean;
    viewMode: string;
    viewModeList?: string[];
    filterList?: string[];
}

interface ViewSchema {
    model: Model;
    collection: Collection;
    options: SearchViewOptions;
}

/**
 * A search panel view.
 */
class SearchView extends View<ViewSchema> {

    constructor(options: SearchViewOptions & {collection: Collection}) {
        super(options);
		logger.info(`>>> Entering constructor(options=${options})`);
		logger.info(`<<< Exiting constructor(options=${options})`);
    }

    protected template: string = 'record/search'

    private scope: string

    private entityType: string

    private searchManager: SearchManager

    private fieldFilterList: string[] | null = null

    private fieldFilterTranslations: Record<string, string>

    private textFilter: string = ''

    private presetName: string | null = null

    private primary: string | null = null

    private presetFilterList: (
        {
            name?: string,
            label?: string,
            id?: string,
            style?: string,
        } | string
    )[]

    private advanced: Record<string, AdvancedFilter | Partial<AdvancedFilter> | Record<string, any> | null>

    private bool: Record<string, boolean> | null = null

    private filtersLayoutName: string = 'filters'

    private disableSavePreset: boolean = false

    private textFilterDisabled: boolean = false

    private toShowApplyFiltersButton: boolean = false

    private toShowResetFiltersText: boolean = false

    private isSearchedWithAdvancedFilter: boolean = false

    private primaryFiltersDisabled: boolean = false

    private viewModeIconClassMap: Record<string, string> = {
        list: 'fas fa-align-justify',
        kanban: 'fas fa-align-left fa-rotate-90',
    }

    readonly FIELD_QUICK_SEARCH_COUNT_THRESHOLD = 4

    private autocompleteLimit: number = 7

    private boolFilterList: string[]

    private viewMode: string

    private viewModeList: string[] | null

    private viewModeDataList: {
        name: string,
        title: string,
        iconClass?: string,
    }[]

    storedTextSearchHelper: StoredTextSearch

    private textSearchStoringDisabled: boolean;

    private currentFilterLabelList: string[] | null = null

    private filtersLabel: HTMLElement | null;

    private applyFiltersContainer: HTMLElement;

    private applyFiltersElement: HTMLElement;

    private filtersButton: HTMLButtonElement;

    private leftDropdownElement: HTMLButtonElement | null;

    private resetButtonElement: HTMLButtonElement | null;

    private addFilterButtonElement: HTMLButtonElement | null;

    private filterListElement: HTMLUListElement | null;

    private fieldQuickSearchInput: HTMLInputElement | null;

    private textFilterInputElement: HTMLInputElement | null;

    private advancedFiltersPanelElement: HTMLElement;

    protected data(): Record<string, any> {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
        return {
            scope: this.scope,
            entityType: this.entityType,
            textFilter: this.textFilter,
            bool: this.bool || {},
            boolFilterList: this.boolFilterList,
            hasFieldQuickSearch: this.fieldFilterList!.length >= this.FIELD_QUICK_SEARCH_COUNT_THRESHOLD,
            filterFieldDataList: this.getFilterFieldDataList(),
            filterDataList: this.getFilterDataList(),
            presetName: this.presetName,
            presetFilterList: this.getPresetFilterList(),
            leftDropdown: this.hasLeftDropdown(),
            textFilterDisabled: this.textFilterDisabled,
            viewMode: this.viewMode,
            viewModeDataList: this.viewModeDataList || [],
            hasViewModeSwitcher: this.viewModeList && this.viewModeList.length > 1,
            isWide: this.options.isWide,
            toShowApplyFiltersButton: this.toShowApplyFiltersButton,
            toShowResetFiltersText: this.toShowResetFiltersText,
            primaryFiltersDisabled: this.primaryFiltersDisabled,
        };
    }

    protected setup() {
		logger.info('>>> Entering setup()');
        this.setupEventHandlers();

        if (!this.collection.entityType) {
            throw new Error("No entity type.");
        }

        this.entityType = this.collection.entityType;
        this.scope = this.options.scope || this.entityType;
		logger.debug(`setup(): this.entityType → ${this.entityType}`);
        this.filtersLayoutName = this.options.filtersLayoutName || this.filtersLayoutName;
        this.primaryFiltersDisabled = this.options.primaryFiltersDisabled || this.primaryFiltersDisabled;
		logger.debug(`setup(): this.scope → ${this.scope}`);

        this.viewModeIconClassMap = {
            ...this.viewModeIconClassMap,
            ...this.getMetadata().get(`clientDefs.${this.scope}.viewModeIconClassMap`),
        };

		logger.debug(`setup(): this.filtersLayoutName → ${this.filtersLayoutName}`);
		logger.debug(`setup(): this.primaryFiltersDisabled → ${this.primaryFiltersDisabled}`);
		logger.debug(`setup(): this.viewModeIconClassMap → ${this.viewModeIconClassMap}`);
        this.searchManager = this.options.searchManager;
		logger.debug(`setup(): this.searchManager → ${this.searchManager}`);

        this.storedTextSearchHelper = new StoredTextSearch(this.scope, this.getHelper().storage);

        this.textSearchStoringDisabled = this.getPreferences().get('textSearchStoringDisabled');

        this.textFilterDisabled = this.options.textFilterDisabled || this.textFilterDisabled ||
            this.getMetadata().get(['clientDefs', this.scope, 'textFilterDisabled']);

		logger.debug(`setup(): this.textFilterDisabled → ${this.textFilterDisabled}`);
        if ('disableSavePreset' in this.options) {
            this.disableSavePreset = this.options.disableSavePreset as boolean;
        }

		logger.debug(`setup(): this.disableSavePreset → ${this.disableSavePreset}`);
        this.viewMode = this.options.viewMode;
        this.viewModeList = this.options.viewModeList ?? null;
		logger.debug(`setup(): this.viewMode → ${this.viewMode}`);

        this.addReadyCondition(() => {
			logger.debug(`setup(): this.viewModeList → ${this.viewModeList}`);
            return this.fieldFilterList !== null;
        });

        const boolFilterList = (this.getMetadata().get(['clientDefs', this.scope, 'boolFilterList']) ?? []) as
            (BoolFilterDefs | string)[];

        this.boolFilterList = boolFilterList
            .filter(item => {
                if (typeof item === 'string') {
					logger.debug(`setup(): this.boolFilterList → ${this.boolFilterList}`);
                    return true;
                }

                item = item || {};

                if (item.aux) {
                    return false;
                }

                if (item.inPortalDisabled && this.getUser().isPortal()) {
                    return false;
                }

                if (item.isPortalOnly && !this.getUser().isPortal()) {
                    return false;
                }

                if (item.accessDataList) {
                    if (!Utils.checkAccessDataList(item.accessDataList, this.getAcl(), this.getUser())) {
                        return false;
                    }
                }

                return true;
            })
            .map(item => {
                if (typeof item === 'string') {
                    return item;
                }

                item = item ?? {};

                return item.name;
            })
            .filter(it => it != null)

        this.fieldFilterTranslations = {};

		logger.debug(`setup(): this.fieldFilterTranslations → ${this.fieldFilterTranslations}`);
        const forbiddenFieldList = this.getAcl().getScopeForbiddenFieldList(this.entityType) || [];

        this.wait(
            new Promise(resolve => {
                this.getHelper().layoutManager.get(this.entityType, this.filtersLayoutName, (list: string[]) => {
					logger.debug(`setup(): forbiddenFieldList → ${forbiddenFieldList}`);
                    this.fieldFilterList = [];

					logger.debug(`setup(): this.fieldFilterList → ${this.fieldFilterList}`);
                    (list ?? []).forEach(field => {
                        if (forbiddenFieldList.includes(field)) {
                            return;
                        }

                        this.fieldFilterList!.push(field);
                        this.fieldFilterTranslations[field] = this.translate(field, 'fields', this.entityType);
                    });

                    resolve(undefined);
                });
            })
        );

        this.setupPresetFilters();

        if (this.getMetadata().get(['scopes', this.entityType, 'stream'])) {
            this.boolFilterList.push('followed');
        }

        if (this.getMetadata().get(`scopes.${this.entityType}.collaborators`) && !this.getUser().isPortal()) {
            this.boolFilterList.push('shared');
        }

        this.loadSearchData();

        if (this.hasAdvancedFilter()) {
            this.isSearchedWithAdvancedFilter = true;
        }

		logger.debug(`setup(): this.isSearchedWithAdvancedFilter → ${this.isSearchedWithAdvancedFilter}`);
        if (this.presetName) {
            let hasPresetListed = false;
			logger.debug(`setup(): hasPresetListed → ${hasPresetListed}`);

            for (const i in this.presetFilterList) {
                const item = this.presetFilterList[i] || {};

                const name = (typeof item === 'string') ? item : item.name;
				logger.debug(`setup(): name → ${name}`);

                if (name === this.presetName) {
                    hasPresetListed = true;

                    break;
                }
            }

            if (!hasPresetListed) {
                this.presetFilterList.push(this.presetName);
            }
        }

        this.model = this.collection.prepareModel();

        this.model.clear();

        this.createFilters();
        this.setupViewModeDataList();

        this.listenTo(this.collection, 'order-changed', () => {
            this.controlResetButtonVisibility();
        });
		logger.info('<<< Exiting setup()');

        this.wait(
            this.getHelper().processSetupHandlers(this, 'record/search')
        );
    }

    private setupEventHandlers() {
		logger.info('>>> Entering setupEventHandlers()');
        this.addHandler('keydown', 'input[data-name="textFilter"]', (e) => {
            if (!(e instanceof KeyboardEvent)) {
                throw new Error();
            }

            const key = Utils.getKeyFromKeyEvent(e);
			logger.warn(`setupEventHandlers(): key → ${key}`);

            if (e.key === 'Enter' || key === 'Enter' || key === 'Control+Enter') {
                this.search();

                this.hideApplyFiltersButton();
            }
        });

        this.addHandler('focus', 'input[data-name="textFilter"]', (_, target) => {
            (target as HTMLInputElement).select();
        });

        this.addHandler('click', '.advanced-filters-apply-container a[data-action="applyFilters"]', () => {
            this.search();
            this.hideApplyFiltersButton();

            this.element.querySelector<HTMLButtonElement>('button.search')?.focus();
        });

        this.addHandler('click', 'button[data-action="search"]', () => {
            this.search();
            this.hideApplyFiltersButton();
        });

        this.addHandler('click', 'a[data-action="addFilter"]', (_, target) => {
            const name = target.dataset.name as string;

            target?.closest('li')?.classList.add('hidden');

            this.addFilter(name);
        });

        this.addHandler('click', '.advanced-filters a.remove-filter', (_, target) => {
            const name = target.dataset.name as string;
			logger.debug(`setupEventHandlers(): name → ${name}`);

            this.removeFilter(name);
        });

		const startTime: number = Date.now();
        this.addActionHandler('reset', () => this.resetFilters());
        this.addActionHandler('refresh', () => this.refresh());
		logger.debug(`setupEventHandlers()=: database operation took ${Date.now() - startTime} ms`);

        this.addActionHandler('selectPreset', (_, target) => {
            const presetName = target.dataset.name || null;

            this.selectPreset(presetName);
        });

        this.addHandler('click', '.dropdown-menu a[data-action="savePreset"]', () => this.savePresetHandler())

        this.addHandler('click', '.dropdown-menu a[data-action="removePreset"]', async () => {
            await this.confirm({message: this.translate('confirmation', 'messages')});

            this.removePreset(this.presetName!);
        });

        this.addHandler('change', '.search-row ul.filter-menu input[data-role="boolFilterCheckbox"]', (e) => {
            e.stopPropagation();

            this.search();
            this.manageLabels();
        });

        this.addActionHandler('switchViewMode', (_, target) => {
            const mode = target.dataset.name as string;

            if (mode === this.viewMode) {
                return;
            }

            this._setViewMode(mode, false, true);
        });

        this.addHandler('keyup', 'input.field-filter-quick-search-input', (_, target) => {
            this.processFieldFilterQuickSearch((target as HTMLInputElement).value);
        });

        this.addHandler('keydown', 'input.field-filter-quick-search-input', (e) => {
            if (!(e instanceof  KeyboardEvent)) {
                return;
            }

            if (e.code === 'Enter') {
                this.addFirstFieldFilter();

                return;
            }

            if (e.code === 'Escape') {
                this.closeAddFieldDropdown();
				logger.info('<<< Exiting setupEventHandlers()');
            }
        });
    }

    private setupPresetFilters() {
		logger.info('>>> Entering setupPresetFilters()');
        if (this.primaryFiltersDisabled) {
            this.presetFilterList = [];

			logger.debug(`setupPresetFilters(): this.presetFilterList → ${this.presetFilterList}`);
            return;
        }

        const filterList = (this.options.filterList ||
            this.getMetadata().get(['clientDefs', this.scope, 'filterList']) || []) as (string | Record<string, any>)[];

        this.presetFilterList = filterList.filter(item => {
            if (typeof item === 'string') {
                return true;
            }

            item = item || {};

            if (item.aux) {
                return false;
            }

            if (item.inPortalDisabled && this.getUser().isPortal()) {
                return false;
            }

            if (item.isPortalOnly && !this.getUser().isPortal()) {
                return false;
            }

            if (item.accessDataList) {
                if (!Utils.checkAccessDataList(item.accessDataList, this.getAcl(), this.getUser())) {
                    return false;
                }
            }

            return true;
        });

        if (this.getMetadata().get(`scopes.${this.scope}.stars`)) {
            this.presetFilterList.unshift({
                name: 'starred',
            });
        }

        const presets = ((this.getPreferences().get('presetFilters') ?? {})[this.scope] ?? []) as string[];
		logger.debug(`setupPresetFilters(): presets → ${presets}`);

        presets.forEach(item => {
            this.presetFilterList.push(item);
        });
		logger.info('<<< Exiting setupPresetFilters()');
    }

    private setupViewModeDataList() {
		logger.info('>>> Entering setupViewModeDataList()');
        if (!this.viewModeList) {
			logger.info('<<< Exiting setupViewModeDataList()');
            return [];
        }

        const list: any = [];

        this.viewModeList.forEach(item => {
            const o = {
                name: item,
                title: this.translate(item, 'listViewModes'),
                iconClass: this.viewModeIconClassMap[item] ?? null,
            };

            list.push(o);
        });

        this.viewModeDataList = list;
		logger.debug(`setupViewModeDataList(): this.viewModeDataList → ${this.viewModeDataList}`);
    }

    /**
     * Set a view mode.
     */
    setViewMode(mode: string) {
		logger.info(`>>> Entering setViewMode(mode=${mode})`);
        this._setViewMode(mode);
		logger.info(`<<< Exiting setViewMode(mode=${mode})`);
    }

    private _setViewMode(mode: string, preventLoop?: boolean, toTriggerEvent?: boolean) {
		logger.info(`>>> Entering _setViewMode(mode=${mode},preventLoop=${preventLoop},toTriggerEvent=${toTriggerEvent})`);
        this.viewMode = mode;

        if (this.isRendered()) {
			logger.debug(`_setViewMode(mode=${mode},preventLoop=${preventLoop},toTriggerEvent=${toTriggerEvent}): this.viewMode → ${this.viewMode}`);
            this.$el.find('[data-action="switchViewMode"]').removeClass('active');
            this.$el.find(`[data-action="switchViewMode"][data-name="${mode}"]`).addClass('active');
        } else if (this.isBeingRendered() && !preventLoop) {
            this.once('after:render', () => {
                this._setViewMode(mode, true);
            });
        }

        this.collection.offset = 0;

        if (toTriggerEvent) {
            this.trigger('change-view-mode', mode);
			logger.info(`<<< Exiting _setViewMode(mode=${mode},preventLoop=${preventLoop},toTriggerEvent=${toTriggerEvent})`);
        }
    }

    private hasLeftDropdown(): boolean {
		logger.info('>>> Entering hasLeftDropdown()');
        if (this.primaryFiltersDisabled && !this.boolFilterList.length) {
            return false;
        }

		logger.info('<<< Exiting hasLeftDropdown()');
        return !!(
            this.presetFilterList.length ||
            this.boolFilterList.length ||
            Object.keys(this.advanced || {}).length
        );
    }

    private handleLeftDropdownVisibility() {
		logger.info('>>> Entering handleLeftDropdownVisibility()');
        if (this.hasLeftDropdown()) {
            this.leftDropdownElement?.classList.remove('hidden');
        } else {
            this.leftDropdownElement?.classList.add('hidden');
			logger.info('<<< Exiting handleLeftDropdownVisibility()');
        }
    }

    private createFilters(callback?: () => void) {
        let i = 0;
        const count = Object.keys(this.advanced || {}).length;
		logger.debug(`createFilters(callback=${callback}): count → ${count}`);

        if (count === 0) {
            if (typeof callback === 'function') {
                callback();
            }
        }

        for (const field in this.advanced) {
            this.createFilter(field, this.advanced[field]!, () => {
                i++;

                if (i === count) {
                    if (typeof callback === 'function') {
                        callback();
                    }
                }
            });
        }
    }

    private removeFilter(name: string) {
		logger.info(`>>> Entering removeFilter(name=${name})`);
        this.element.querySelector(`ul.filter-list li[data-name="${name}"]`)
            ?.classList.remove('hidden');

		const _start_removeFilter_600 = Date.now();
        //
        const container = this.getView(`filter-${name}`)?.element?.closest('div.filter');
			logger.debug(`removeFilter(name=${name}): container → ${container}`);
            //.$el.closest('div.filter');

        this.clearView(`filter-${name}`);

        container?.remove();

        delete this.advanced[name];

        this.presetName = this.primary;

		logger.debug(`removeFilter(name=${name}): this.presetName → ${this.presetName}`);
        this.updateAddFilterButton();
        this.fetch();
        this.updateSearch();
        this.manageLabels();
        this.handleLeftDropdownVisibility();
        this.controlResetButtonVisibility();

        if (this.isSearchedWithAdvancedFilter) {
            this.hasAdvancedFilter() ?
                this.showApplyFiltersButton() :
                this.showResetFiltersButton();

            this.applyFiltersElement.focus();

			logger.debug(`removeFilter(name=${name}): API call took ${Date.now() - _start_removeFilter_600} ms`);
            return;
        }

        if (!this.hasAdvancedFilter()) {
            this.hideApplyFiltersButton();
        }
		logger.info(`<<< Exiting removeFilter(name=${name})`);
    }

    private addFilter(name: string) {
		logger.info(`>>> Entering addFilter(name=${name})`);
        this.advanced[name] = {};

        this.presetName = this.primary;

		logger.debug(`addFilter(name=${name}): this.presetName → ${this.presetName}`);
        this.createFilter(name, {}, view => {
            view.populateDefaults();

            this.fetch();
			const _start_addFilter_638 = Date.now();
			logger.debug(`addFilter(name=${name}): API call took ${Date.now() - _start_addFilter_638} ms`);
            this.updateSearch();

            if (view.getFieldView()?.initialSearchIsNotIdle) {
                this.showApplyFiltersButton();
            }
        });

        this.updateAddFilterButton();
        this.handleLeftDropdownVisibility();

        this.manageLabels();
        this.controlResetButtonVisibility();
		logger.info(`<<< Exiting addFilter(name=${name})`);
    }

    private refresh() {
		logger.info('>>> Entering refresh()');
        Ui.notifyWait();

		const _start_refresh_661 = Date.now();
        this.collection.abortLastFetch();
        this.collection.reset();

        this.collection.fetch().then(() => {
            Ui.notify(false);
        });
		logger.debug(`refresh(): API call took ${Date.now() - _start_refresh_661} ms`);
    }

    private selectPreset(presetName: string | null, forceClearAdvancedFilters?: boolean) {
		logger.info(`>>> Entering selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters})`);
        const wasPreset = !(this.primary === this.presetName);

		logger.debug(`selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters}): wasPreset → ${wasPreset}`);
        this.presetName = presetName;

		logger.debug(`selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters}): presetName → ${presetName}`);
		logger.debug(`selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters}): this.presetName → ${this.presetName}`);
        const advanced = this.getPresetData();

		logger.debug(`selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters}): advanced → ${advanced}`);
        this.primary = this.getPrimaryFilterName();

        const isPreset = !(this.primary === this.presetName);
		logger.debug(`selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters}): isPreset → ${isPreset}`);

        if (forceClearAdvancedFilters || wasPreset || isPreset || Object.keys(advanced).length) {
            this.removeFilters();
            this.advanced = advanced;
        }

		logger.debug(`selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters}): this.advanced → ${this.advanced}`);
        this.updateSearch();
        this.manageLabels();

        this.createFilters(async () => {
            await this.reRender();

            this.element.querySelector<HTMLElement>('.filters-button')
                ?.focus({preventScroll: true});
        });

        this.updateCollection();
		logger.info(`<<< Exiting selectPreset(presetName=${presetName},forceClearAdvancedFilters=${forceClearAdvancedFilters})`);
    }

    private removeFilters() {
		logger.info('>>> Entering removeFilters()');
        this.advancedFiltersPanelElement.innerHTML = '';

        for (const name in this.advanced) {
            this.clearView('filter-' + name);
			logger.info('<<< Exiting removeFilters()');
        }
    }

    private resetFilters() {
		logger.info('>>> Entering resetFilters()');
        this.trigger('reset');

        this.collection.resetOrderToDefault();

        this.textFilter = '';

		logger.debug(`resetFilters(): this.textFilter → ${this.textFilter}`);
        this.selectPreset(this.presetName, true);
        this.hideApplyFiltersButton();
        this.trigger('update-ui');
		logger.info('<<< Exiting resetFilters()');
    }

    private savePreset(name: string) {
		logger.info(`>>> Entering savePreset(name=${name})`);
        const id = 'f' + (Math.floor(Math.random() * 1000001)).toString();

		logger.debug(`savePreset(name=${name}): id → ${id}`);
		const _startApi_savePreset_721 = Date.now();
		logger.debug(`savePreset(name=${name}): API call took ${Date.now() - _startApi_savePreset_721} ms`);
        this.fetch();
        this.updateSearch();

        const presetFilters = this.getPreferences().get('presetFilters') || {};
		logger.debug(`savePreset(name=${name}): presetFilters → ${presetFilters}`);

        if (!(this.scope in presetFilters)) {
            presetFilters[this.scope] = [];
        }

        const data = {
            id: id,
            name: id,
            label: name,
            data: this.advanced,
            primary: this.primary,
        };

        presetFilters[this.scope].push(data);

        this.presetFilterList.push(data);

        this.getPreferences().once('sync', () => {
            this.getPreferences().trigger('update');
            this.updateSearch()
        });

        this.getPreferences().save({'presetFilters': presetFilters}, {patch: true});

        this.presetName = id;
		logger.debug(`savePreset(name=${name}): this.presetName → ${this.presetName}`);
    }

    private removePreset(id: string) {
		logger.info(`>>> Entering removePreset(id=${id})`);
        const presetFilters = this.getPreferences().get('presetFilters') || {};

		logger.debug(`removePreset(id=${id}): presetFilters → ${presetFilters}`);
        if (!(this.scope in presetFilters)) {
            presetFilters[this.scope] = [];
        }

        let list: any[];

        list = presetFilters[this.scope];

        list.forEach((item, i) => {
            if (item.id === id) {
                list.splice(i, 1);
            }
        });

        list = this.presetFilterList;

        list.forEach((item, i) => {
            if (item.id === id) {
                list.splice(i, 1);
            }
        });

        this.getPreferences().set('presetFilters', presetFilters);
        this.getPreferences().save({patch: true});
        this.getPreferences().trigger('update');

        this.presetName = this.primary;
        this.advanced = {};
		logger.debug(`removePreset(id=${id}): this.presetName → ${this.presetName}`);

        this.removeFilters();
		logger.debug(`removePreset(id=${id}): this.advanced → ${this.advanced}`);

        this.render();
        this.updateSearch();
        this.updateCollection();
		logger.info(`<<< Exiting removePreset(id=${id})`);
    }

    private updateAddFilterButton() {
		logger.info('>>> Entering updateAddFilterButton()');
        const noFields = !Array.from(this.filterListElement?.children ?? [])
            .some(li => {
                return !li.classList.contains('hidden') &&
                    !li.classList.contains('dropdown-header') &&
                    !li.classList.contains('quick-search-list-item');
            });

		logger.debug(`updateAddFilterButton(): noFields → ${noFields}`);
        if (noFields) {
            this.addFilterButtonElement?.classList.add('disabled');
        } else {
            this.addFilterButtonElement?.classList.remove('disabled');
        }

        this.trigger('update-ui');
		logger.info('<<< Exiting updateAddFilterButton()');
    }

    protected afterRender() {
		logger.info('>>> Entering afterRender()');
        this.filtersLabel = this.element.querySelector<HTMLElement>('.search-row span.filters-label');
        this.applyFiltersContainer = this.element.querySelector('.advanced-filters-apply-container')!;
        this.applyFiltersElement = this.applyFiltersContainer.querySelector('[data-action="applyFilters"]')!;
        this.filtersButton = this.element.querySelector<HTMLButtonElement>('.search-row button.filters-button')!;
        this.leftDropdownElement = this.element.querySelector('div.search-row div.left-dropdown');
        this.resetButtonElement = this.element.querySelector('[data-action="reset"]');
        this.filterListElement = this.element.querySelector<HTMLUListElement>('ul.filter-list');
        this.fieldQuickSearchInput = this.filterListElement
            ?.querySelector<HTMLInputElement>('input.field-filter-quick-search-input') ?? null;
        this.addFilterButtonElement = this.element.querySelector<HTMLButtonElement>('button.add-filter-button');
		logger.debug(`afterRender(): this.fieldQuickSearchInput → ${this.fieldQuickSearchInput}`);
        this.textFilterInputElement = this.element.querySelector<HTMLInputElement>('input.text-filter');

        this.updateAddFilterButton();

        this.advancedFiltersPanelElement = this.element.querySelector<HTMLElement>('.advanced-filters')!;

        this.manageLabels();
        this.controlResetButtonVisibility();
        this.initQuickSearchUi();
        this.initTextSearchAutocomplete();
		logger.info('<<< Exiting afterRender()');
    }

    private initTextSearchAutocomplete() {
		logger.info('>>> Entering initTextSearchAutocomplete()');
        if (this.textSearchStoringDisabled || !this.textFilterInputElement) {
            return;
        }

        const autocomplete = new Autocomplete(this.textFilterInputElement, {
            triggerSelectOnValidInput: false,
            focusOnSelect: true,
            onSelect: () => {
                setTimeout(() => autocomplete.hide(), 1);
            },
            lookupFunction: query => {
                return Promise.resolve(
                    this.storedTextSearchHelper.match(query, this.autocompleteLimit)
                        .map(item => ({value: item}))
                );
            },
            formatResult: item => {
                // @todo Refactor.
                return $('<span>')
                    .append(
                        $('<a>')
                            .attr('data-action', 'clearStoredTextSearch')
                            .attr('role', 'button')
                            .attr('data-value', item.value)
                            .attr('title', this.translate('Remove'))
                            .html('<span class="fas fa-times fa-sm"></span>')
                            .addClass('pull-right text-soft'),
                        $('<span>')
                            .text(item.value)
                    )
                    .get(0)!.innerHTML as string;
            },
            beforeRender: container => {
                // @todo Refactor.
                const $container = $(container);
                $container.addClass('text-search-suggestions');

                $container.find('a[data-action="clearStoredTextSearch"]').on('click', e => {
                    e.stopPropagation();
                    e.preventDefault();

                    const text = e.currentTarget.getAttribute('data-value');
                    this.storedTextSearchHelper?.remove(text as string);

                    autocomplete.hide();
                    // 200 is hardcoded in autocomplete lib.

                    setTimeout(() => this.textFilterInputElement?.focus(), 201);
                });
            },
        });

		logger.debug(`initTextSearchAutocomplete(): autocomplete → ${autocomplete}`);
        this.once('render remove', () => autocomplete.dispose());
		logger.info('<<< Exiting initTextSearchAutocomplete()');
    }

    private initQuickSearchUi() {
		logger.info('>>> Entering initQuickSearchUi()');
        if (!this.addFilterButtonElement) {
            return;
        }

        const parent = this.addFilterButtonElement.parentElement;

        // @ts-ignore
        $(parent).on('show.bs.dropdown', () => {
            setTimeout(() => {
                if (!this.fieldQuickSearchInput) {
                    return;
                }

                this.fieldQuickSearchInput.focus();

                const width = this.fieldQuickSearchInput?.offsetWidth;

                this.fieldQuickSearchInput.style.minWidth = width.toString() + 'px';
            }, 1);
        });

        // @ts-ignore
        $(parent).on('hide.bs.dropdown', () => {
            this.resetFieldFilterQuickSearch();

            if (this.fieldQuickSearchInput) {
                this.fieldQuickSearchInput.style.minWidth = '';
            }
        });
		logger.info('<<< Exiting initQuickSearchUi()');
    }

    private manageLabels() {
		logger.info('>>> Entering manageLabels()');
        this.element.querySelectorAll<HTMLLIElement>('ul.dropdown-menu > li.preset-control')
            .forEach(li => li.classList.add('hidden'))

        this.currentFilterLabelList = [];

		logger.debug(`manageLabels(): this.currentFilterLabelList → ${this.currentFilterLabelList}`);
        this.managePresetFilters();
        this.manageBoolFilters();

        if (!this.filtersLabel) {
            return;
        }

        this.filtersLabel.innerHTML = this.currentFilterLabelList
            .map(it => this.getHelper().escapeString(it))
            .join(' &middot; ');
			logger.info('<<< Exiting manageLabels()');
    }

    private toShowResetButton(): boolean {
		logger.info('>>> Entering toShowResetButton()');
        if (this.textFilter) {
            return true;
        }

        const presetName = this.presetName || null;
        const primary = this.primary;

        if (!presetName || presetName === primary) {
            if (Object.keys(this.advanced).length) {
                return true;
            }
        }

        if (
            this.collection.orderBy !== this.collection.defaultOrderBy ||
            this.collection.order !== this.collection.defaultOrder
        ) {
		logger.info('<<< Exiting toShowResetButton()');
            return true;
        }

        return false;
    }

    private controlResetButtonVisibility() {
		logger.info('>>> Entering controlResetButtonVisibility()');
        if (!this.resetButtonElement) {
            return;
        }

        if (this.toShowResetButton()) {
            this.resetButtonElement.style.visibility = 'visible'

            return;
        }

        this.resetButtonElement.style.visibility = 'hidden';
		logger.info('<<< Exiting controlResetButtonVisibility()');
    }

    private managePresetFilters() {
		logger.info('>>> Entering managePresetFilters()');
        let presetName = this.presetName || null;
        const primary = this.primary;

        this.$el.find('ul.filter-menu a.preset span').remove();

        let filterLabel = this.translate('all', 'presetFilters', this.entityType);
		logger.debug(`managePresetFilters(): filterLabel → ${filterLabel}`);
        let filterStyle: string | null = 'default';

        if (!presetName && primary) {
            presetName = primary;
        }

        if (presetName && presetName !== primary) {
            this.advancedFiltersPanelElement.classList.add('hidden');

            let label = null;
            let style = 'default';
            let id = null;
			logger.debug(`managePresetFilters(): id → ${id}`);

            this.presetFilterList.forEach(item => {
                if (typeof item !== 'string' && item.name === presetName) {
                    label = item.label || false;
                    style = item.style || 'default';
                    id = item.id;
                }
            });

            label = label || this.translate(this.presetName!, 'presetFilters', this.entityType);

            filterLabel = label;
            filterStyle = style;

            if (id) {
                this.$el.find('ul.dropdown-menu > li.divider.preset-control').removeClass('hidden');
                this.$el.find('ul.dropdown-menu > li.preset-control.remove-preset').removeClass('hidden');
            }
        } else {
            this.advancedFiltersPanelElement.classList.remove('hidden');

            if (Object.keys(this.advanced).length !== 0) {
                if (!this.disableSavePreset) {
                    this.$el.find('ul.dropdown-menu > li.divider.preset-control').removeClass('hidden');
                    this.$el.find('ul.dropdown-menu > li.preset-control.save-preset').removeClass('hidden');
                    this.$el.find('ul.dropdown-menu > li.preset-control.remove-preset').addClass('hidden');
                }
            }

            if (primary) {
                const label = this.translate(primary, 'presetFilters', this.entityType);
				logger.debug(`managePresetFilters(): label → ${label}`);
                const style = this.getPrimaryFilterStyle();
				logger.debug(`managePresetFilters(): style → ${style}`);

                filterLabel = label;
                filterStyle = style;
            }
        }

        this.currentFilterLabelList!.push(filterLabel);

        this.filtersButton.classList
            .remove(...[
                'text-primary',
                'text-danger',
                'text-success',
                'text-info',
                'text-warning',
            ]);


        if (filterStyle !== 'default') {
            this.filtersButton.classList.add(`text-${filterStyle}`);
        }

        presetName = presetName || '';

		logger.debug(`managePresetFilters(): presetName → ${presetName}`);
        this.$el
            .find('ul.filter-menu a.preset[data-name="'+presetName+'"]')
            .prepend('<span class="fas fa-check check-icon pull-right"></span>');
    }

    manageBoolFilters() {
		logger.info('>>> Entering manageBoolFilters()');
        (this.boolFilterList ?? []).forEach((item) => {
            if (this.bool && this.bool[item]) {
                const label = this.translate(item, 'boolFilters', this.entityType);
				logger.debug(`manageBoolFilters(): label → ${label}`);

                this.currentFilterLabelList!.push(label);
				logger.info('<<< Exiting manageBoolFilters()');
            }
        });
    }

    search() {
		logger.info('>>> Entering search()');
        this.fetch();
        this.updateSearch();
		const _start_search_1068 = Date.now();
		logger.debug(`search(): API call took ${Date.now() - _start_search_1068} ms`);
        this.updateCollection();
        this.controlResetButtonVisibility();
        this.storeTextSearch();

        this.isSearchedWithAdvancedFilter = this.hasAdvancedFilter();
		logger.info('<<< Exiting search()');
    }

    hasAdvancedFilter() {
		logger.info('>>> Entering hasAdvancedFilter()');
		logger.info('<<< Exiting hasAdvancedFilter()');
        return Object.keys(this.advanced).length > 0;
    }

    private getFilterDataList() {
		logger.info('>>> Entering getFilterDataList()');
        const list = [];

        for (const field in this.advanced) {
            list.push({
                key: `filter-${field}`,
                name: field,
            });
        }

		logger.info('<<< Exiting getFilterDataList()');
        return list;
    }

    private async updateCollection() {
		logger.info('>>> Entering updateCollection()');
        this.collection.abortLastFetch();
        this.collection.reset();
		const _start_updateCollection_1095 = Date.now();
        this.collection.where = this.searchManager.getWhere();
        this.collection.offset = 0;

        Ui.notifyWait();

        await this.collection.fetch();

		logger.debug(`updateCollection(): API call took ${Date.now() - _start_updateCollection_1095} ms`);
        Ui.notify(false);
		logger.info('<<< Exiting updateCollection()');
    }

    private getPresetFilterList(): PresetFilter[] {
		logger.info('>>> Entering getPresetFilterList()');
        const output: any = [];

        this.presetFilterList.forEach(item => {
            if (typeof item == 'string') {
                item = {name: item};
            }

            output.push(item);
        });

		logger.info('<<< Exiting getPresetFilterList()');
        return output;
    }

    private getPresetData() {
		logger.info('>>> Entering getPresetData()');
        let data = {};

        this.getPresetFilterList().forEach(item => {
            if (item.name === this.presetName) {
                data = Utils.clone(item.data || {});
            }
        });

		logger.info('<<< Exiting getPresetData()');
        return data;
    }

    private getPrimaryFilterName() {
		logger.info('>>> Entering getPrimaryFilterName()');
        let primaryFilterName = null;

		logger.debug(`getPrimaryFilterName(): primaryFilterName → ${primaryFilterName}`);
        this.getPresetFilterList().forEach(item => {
            if (item.name !== this.presetName) {
                return;
            }

            if (!('data' in item)) {
                primaryFilterName = item.name;
            } else if (item.primary) {
                primaryFilterName = item.primary;
            }
        });

		logger.info('<<< Exiting getPrimaryFilterName()');
        return primaryFilterName;
    }

    private getPrimaryFilterStyle(): string | null {
		logger.info('>>> Entering getPrimaryFilterStyle()');
        let style = null;

        this.getPresetFilterList().forEach(item => {
            if (item.name === this.primary) {
                style = item.style || 'default';
            }
        });

		logger.debug(`getPrimaryFilterStyle(): style → ${style}`);
		logger.info('<<< Exiting getPrimaryFilterStyle()');
        return style;
    }

    private loadSearchData() {
		logger.info('>>> Entering loadSearchData()');
        const searchData = this.searchManager.get();

		logger.debug(`loadSearchData(): searchData → ${searchData}`);
        this.textFilter = searchData.textFilter ?? '';

		logger.debug(`loadSearchData(): this.textFilter → ${this.textFilter}`);
        if ('presetName' in searchData) {
            this.presetName = searchData.presetName ?? null;
        }

		logger.debug(`loadSearchData(): this.presetName → ${this.presetName}`);
        let primaryIsSet = false;
		logger.debug(`loadSearchData(): primaryIsSet → ${primaryIsSet}`);

        if ('primary' in searchData) {
            this.primary = searchData.primary ?? null;

			logger.debug(`loadSearchData(): this.primary → ${this.primary}`);
            if (!this.presetName) {
                this.presetName = this.primary;
            }

            primaryIsSet = true;
        }

        if (this.presetName) {
            this.advanced = _.extend(Utils.clone(this.getPresetData()), searchData.advanced);

            if (!primaryIsSet) {
                this.primary = this.getPrimaryFilterName();
            }
        } else {
            this.advanced = Utils.clone(searchData.advanced ?? {});
        }

        this.bool = searchData.bool ?? null;
		logger.debug(`loadSearchData(): this.bool → ${this.bool}`);
    }


    private async createFilter(
        name: string,
        params: Record<string, any>,
        callback: CreateFilterCallback,
        noRender?: boolean,
    ) {
	logger.info(`>>> Entering createFilter(name=${name},params=${params},callback=${callback},noRender=${noRender})`);

        params = params || {};

        let rendered = false;
		logger.debug(`createFilter(name=${name},params=${params},callback=${callback},noRender=${noRender}): rendered → ${rendered}`);

        if (this.isRendered()) {
            rendered = true;

            this.advancedFiltersPanelElement.append(
                (() => {
                    const div = document.createElement('div');
					logger.debug(`createFilter(name=${name},params=${params},callback=${callback},noRender=${noRender}): div → ${div}`);
					logger.debug(`createFilter(name=${name},params=${params},callback=${callback},noRender=${noRender}): div.className → ${div.className}`);
                    div.dataset.name = name;
                    div.className = `filter filter-${name}`
                    return div;
                })()
            );
        }

        const view = new FilterView({
            name: name,
            model: this.model,
            params: params,
        });

		logger.debug(`createFilter(name=${name},params=${params},callback=${callback},noRender=${noRender}): view → ${view}`);
        await this.assignView(`filter-${name}`, view, `.filter[data-name="${name}"]`);

        if (typeof callback === 'function') {
            view.once('after:render', () => callback(view));
        }

        if (rendered && !noRender) {
            view.render().then(() => {});
        }

        this.listenTo(view, 'change', () => {
            let toShowApply = this.isSearchedWithAdvancedFilter;
			logger.debug(`createFilter(name=${name},params=${params},callback=${callback},noRender=${noRender}): toShowApply → ${toShowApply}`);

            if (!toShowApply) {
                const data = view.getFieldView()?.fetchSearch();

                if (data) {
                    toShowApply = true;
                }
            }

            if (!toShowApply) {
                return;
            }

            this.showApplyFiltersButton();
        });

        this.listenTo(view, 'search', () => {
            this.search();
            this.hideApplyFiltersButton();
        });
		logger.info(`<<< Exiting createFilter(name=${name},params=${params},callback=${callback},noRender=${noRender})`);
    }

    private fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_1263 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_1263} ms`);
        let value = this.textFilterInputElement?.value ?? '';
        value = value.trim();

		logger.debug(`fetch(): value → ${value}`);
        this.textFilter = value;

        this.bool = {};
		logger.debug(`fetch(): this.textFilter → ${this.textFilter}`);

        this.boolFilterList.forEach(name => {
			logger.debug(`fetch(): this.bool → ${this.bool}`);
            this.bool![name] = this.element
                .querySelector<HTMLInputElement>(`input[data-name="${name}"][data-role="boolFilterCheckbox"]`)
                ?.checked == true;
        });

        for (const field in this.advanced) {
            const view = this.getView(`filter-${field}`)
                ?.getView<BaseFieldView>('field');

			logger.debug(`fetch(): view → ${view}`);
            if (!view) {
                continue;
            }

            this.advanced[field] = view.fetchSearch();

            view.setSearchParams(Utils.clone(this.advanced[field] ?? {}));
			logger.info('<<< Exiting fetch()');
        }
    }

    private updateSearch() {
		logger.info('>>> Entering updateSearch()');
        this.searchManager.set({
            textFilter: this.textFilter,
            advanced: this.advanced as Record<string, AdvancedFilter>,
            bool: this.bool ?? {},
            presetName: this.presetName ?? null,
            primary: this.primary,
        });
		logger.info('<<< Exiting updateSearch()');
    }

    private getFilterFieldDataList() {
		logger.info('>>> Entering getFilterFieldDataList()');
        const defs = [];

        for (const field of this.fieldFilterList!) {
            const o = {
                name: field,
                checked: (field in this.advanced),
                label: this.fieldFilterTranslations[field] || field,
            };

            defs.push(o);
        }

		logger.info('<<< Exiting getFilterFieldDataList()');
        return defs;
    }

    private showResetFiltersButton() {
		logger.info('>>> Entering showResetFiltersButton()');
        this.toShowApplyFiltersButton = true;
        this.toShowResetFiltersText = true;

		logger.debug(`showResetFiltersButton(): this.toShowApplyFiltersButton → ${this.toShowApplyFiltersButton}`);
        this.applyFiltersContainer.classList.remove('hidden');
        this.applyFiltersContainer.querySelector('.text-apply')?.classList.add('hidden');
		logger.debug(`showResetFiltersButton(): this.toShowResetFiltersText → ${this.toShowResetFiltersText}`);
        this.applyFiltersContainer.querySelector('.text-reset')?.classList.remove('hidden');
		logger.info('<<< Exiting showResetFiltersButton()');
    }

    private showApplyFiltersButton() {
		logger.info('>>> Entering showApplyFiltersButton()');
        this.toShowApplyFiltersButton = true;
        this.toShowResetFiltersText = false;

		logger.debug(`showApplyFiltersButton(): this.toShowApplyFiltersButton → ${this.toShowApplyFiltersButton}`);
        this.applyFiltersContainer.classList.remove('hidden');

		logger.debug(`showApplyFiltersButton(): this.toShowResetFiltersText → ${this.toShowResetFiltersText}`);
        this.applyFiltersContainer.querySelector('.text-reset')?.classList.add('hidden');
        this.applyFiltersContainer.querySelector('.text-apply')?.classList.remove('hidden');
		logger.info('<<< Exiting showApplyFiltersButton()');
    }

    private hideApplyFiltersButton() {
		logger.info('>>> Entering hideApplyFiltersButton()');
        this.toShowApplyFiltersButton = false;
        this.toShowResetFiltersText = false;

		logger.debug(`hideApplyFiltersButton(): this.toShowApplyFiltersButton → ${this.toShowApplyFiltersButton}`);
		logger.debug(`hideApplyFiltersButton(): this.toShowResetFiltersText → ${this.toShowResetFiltersText}`);
        this.applyFiltersContainer.classList.add('hidden');
    }

    selectPreviousPreset() {
		logger.info('>>> Entering selectPreviousPreset()');
        const list = Utils.clone(this.getPresetFilterList());

		logger.debug(`selectPreviousPreset(): list → ${list}`);
        list.unshift({name: null});

        if (list.length === 1) {
            return;
        }

        const index = list.findIndex(item => item.name === this.presetName) - 1;

        if (index < 0) {
            return;
        }

        const preset = list[index];

        this.selectPreset(preset.name);
		logger.info('<<< Exiting selectPreviousPreset()');
    }

    selectNextPreset() {
		logger.info('>>> Entering selectNextPreset()');
        const list = Utils.clone(this.getPresetFilterList());

		logger.debug(`selectNextPreset(): list → ${list}`);
        list.unshift({name: null});

        if (list.length === 1) {
            return;
        }

        const index = list.findIndex(item => item.name === this.presetName) + 1;

        if (index >= list.length) {
            return;
        }

        const preset = list[index];

        this.selectPreset(preset.name);
		logger.info('<<< Exiting selectNextPreset()');
    }

    private processFieldFilterQuickSearch(text: string) {
		logger.info(`>>> Entering processFieldFilterQuickSearch(text=${text})`);
        text = text.trim();
        text = text.toLowerCase();

		logger.debug(`processFieldFilterQuickSearch(text=${text}): text → ${text}`);
        const lis = this.filterListElement!.querySelectorAll<HTMLLIElement>('li.filter-item');
		logger.debug(`processFieldFilterQuickSearch(text=${text}): lis → ${lis}`);

        if (text === '') {
            lis.forEach(element => element.classList.remove('search-hidden'));

            return;
        }

        lis.forEach(element => element.classList.add('search-hidden'));

        this.fieldFilterList!.forEach(field => {
            let label = this.fieldFilterTranslations[field] || field;
            label = label.toLowerCase();
			logger.debug(`processFieldFilterQuickSearch(text=${text}): label → ${label}`);

            const wordList = label.split(' ');
			logger.debug(`processFieldFilterQuickSearch(text=${text}): wordList → ${wordList}`);

            let matched = label.indexOf(text) === 0;
			logger.debug(`processFieldFilterQuickSearch(text=${text}): matched → ${matched}`);

            if (!matched) {
                matched = wordList
                    .filter(word => word.length > 3 && word.indexOf(text) === 0)
                    .length > 0;
            }

            if (matched) {
                Array.from(lis)
                    .filter(li => li.dataset.name === field)
                    .forEach(li => li.classList.remove('search-hidden'));
            }
        });
		logger.info(`<<< Exiting processFieldFilterQuickSearch(text=${text})`);
    }

    private resetFieldFilterQuickSearch() {
		logger.info('>>> Entering resetFieldFilterQuickSearch()');
        if (!this.fieldQuickSearchInput) {
            return;
        }

        this.fieldQuickSearchInput.value = ''

        this.filterListElement?.querySelectorAll('li.filter-item')
            .forEach(li => li.classList.remove('search-hidden'));
			logger.info('<<< Exiting resetFieldFilterQuickSearch()');
    }

    private addFirstFieldFilter() {
		logger.info('>>> Entering addFirstFieldFilter()');
        const first = this.filterListElement
            ?.querySelectorAll<HTMLLIElement>('li.filter-item:not(.hidden):not(.search-hidden)')[0] ?? null;

        if (!first) {
            return;
        }

        const name = first.dataset.name!;
		logger.debug(`addFirstFieldFilter(): name → ${name}`);

        first.classList.add('hidden');

        this.closeAddFieldDropdown();
        this.addFilter(name);
        this.resetFieldFilterQuickSearch();
		logger.info('<<< Exiting addFirstFieldFilter()');
    }

    private closeAddFieldDropdown() {
		logger.info('>>> Entering closeAddFieldDropdown()');
        if (!this.addFilterButtonElement) {
            return;
        }

        const dropdown = this.addFilterButtonElement.parentElement?.querySelector('[data-toggle="dropdown"]');
		logger.debug(`closeAddFieldDropdown(): dropdown → ${dropdown}`);

        if (!dropdown) {
            return;
        }

        // @ts-ignore
        $(dropdown).dropdown('toggle');
		logger.info('<<< Exiting closeAddFieldDropdown()');
    }

    private storeTextSearch() {
		logger.info('>>> Entering storeTextSearch()');
        if (!this.textFilter) {
            return;
        }

        if (this.textSearchStoringDisabled) {
            return;
        }

        this.storedTextSearchHelper.store(this.textFilter);
		logger.info('<<< Exiting storeTextSearch()');
    }

    private async savePresetHandler() {
		logger.info('>>> Entering savePresetHandler()');
        const view = new SaveFiltersModalView();

		logger.debug(`savePresetHandler(): view → ${view}`);
        await this.assignView('savePreset', view);

        this.listenToOnce(view, 'save', (name: string) => {
            this.savePreset(name);

            view.close();
            this.removeFilters();
            this.createFilters(() => this.render());
        });

        await view.render();
		logger.info('<<< Exiting savePresetHandler()');
    }
}

export default SearchView;
