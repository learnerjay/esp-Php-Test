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

import MainView, {MainViewOptions} from 'views/main';
import SearchManager from 'search-manager';
import RecordModal from 'helpers/record-modal';
import Utils from 'utils';
import PipelinesHelper from 'helpers/misc/pipelines';
import Collection from 'collection';
import type SearchView from 'views/record/search';
import type View from 'view';
import Ui from 'ui';
import type ListRecordView from 'views/record/list';
import EditModalView from 'views/modals/edit';
const logger = console;

export interface ListViewSchema {
    collection: Collection;
    options: ListViewOptions;
}

export interface ListViewOptions extends MainViewOptions {
    defaultViewMode?: string;
    params?: Record<string, any> & {
        rootUrl?: string;
        primaryFilter?: string | null;
        fromAdmin?: boolean;
    };
    recordView?: string;
}

/**
 * A list view.
 */
class ListView<S extends ListViewSchema = ListViewSchema> extends MainView<S> {

    protected template = 'list'

    readonly name: string = 'List'

    protected optionsToPass: string[] = []

    /**
     * A header view name.
     */
    protected headerView: string = 'views/header'

    /**
     * A search view name.
     */
    protected searchView: string = 'views/record/search'

    /**
     * A record/list view name.
     */
    protected recordView: string = 'views/record/list'

    /**
     * A record/kanban view name.
     */
    protected recordKanbanView: string = 'views/record/kanban'

    /**
     * Has a search panel.
     */
    protected searchPanel: boolean = true

    /**
     * A search manager.
     */
    protected searchManager: SearchManager | null = null

    /**
     * Has a create button.
     */
    protected createButton: boolean = true

    /**
     * To use a modal dialog when creating a record.
     */
    protected quickCreate: boolean = false

    /**
     * After create a view will be stored, so it can be re-used after.
     * Useful to avoid re-rendering when come back the list view.
     */
    readonly storeViewAfterCreate: boolean = false

    /**
     * After update a view will be stored, so it can be re-used after.
     * Useful to avoid re-rendering when come back the list view.
     */
    readonly storeViewAfterUpdate: boolean = true

    /**
     * Use a current URL as a root URL when open a record. To be able to return to the same URL.
     */
    protected keepCurrentRootUrl: boolean = false

    /**
     * A view mode. 'list', 'kanban'.
     */
    protected viewMode: string

    /**
     * An available view mode list.
     */
    protected viewModeList: string[]

    /**
     * A default view mode.
     */
    protected defaultViewMode: string = 'list'

    readonly MODE_LIST = 'list'
    readonly MODE_KANBAN = 'kanban'

    protected entityType: string | null

    protected defaultOrderBy: string | null

    protected defaultOrder: 'asc' | 'desc' | boolean | null

    /**
     * Root data. To be passed to the detail record view when following to a record.
     *
     * @since 9.0.0
     */
    protected rootData: Record<string, unknown>

    private collectionUrl: string | null

    private collectionMaxSize: number

    /**
     * @internal
     */
    protected _primaryFilter: string | null;

    private _fromAdmin: boolean;

    protected shortcutKeys: (Record<string, (event: KeyboardEvent) => void>) | null = {
        'Control+Space': function (this: ListView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlSpace(e);
        },
        /** @this ListView */       'Control+Slash': function (this: ListView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlSlash(e);
        },
        'Control+Comma': function (this: ListView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlComma(e);
        },
        'Control+Period': function (this: ListView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlPeriod(e);
        },
        'Control+ArrowLeft': function (this: ListView, e: KeyboardEvent) {
            this.handleShortcutKeyControlArrowLeft(e);
        },
        'Control+ArrowRight': function (this: ListView, e: KeyboardEvent) {
            this.handleShortcutKeyControlArrowRight(e);
        },
    }

    protected setup() {
		logger.info('>>> Entering setup()');
        this.collection.maxSize = this.getConfig().get('recordsPerPage') || this.collection.maxSize;

        this.collectionUrl = this.collection.url;
        this.collectionMaxSize = this.collection.maxSize;
		logger.debug(`setup(): this.collectionUrl → ${this.collectionUrl}`);

        this.rootData = {};
		logger.debug(`setup(): this.collectionMaxSize → ${this.collectionMaxSize}`);

        this._primaryFilter = this.options.params?.primaryFilter ?? null;
		logger.debug(`setup(): this.rootData → ${this.rootData}`);
        this._fromAdmin = this.options.params?.fromAdmin ?? false;

		logger.debug(`setup(): this._primaryFilter → ${this._primaryFilter}`);
        this.setupModes();
        this.setViewMode(this.viewMode);
		logger.debug(`setup(): this._fromAdmin → ${this._fromAdmin}`);

        if (this.getMetadata().get(['clientDefs', this.scope, 'searchPanelDisabled'])) {
            this.searchPanel = false;
        }

		logger.debug(`setup(): this.searchPanel → ${this.searchPanel}`);
        if (this.getUser().isPortal()) {
            if (this.getMetadata().get(['clientDefs', this.scope, 'searchPanelInPortalDisabled'])) {
                this.searchPanel = false;
            }
        }

        if (this.getMetadata().get(['clientDefs', this.scope, 'createDisabled'])) {
            this.createButton = false;
        }

		logger.debug(`setup(): this.createButton → ${this.createButton}`);
        this.entityType = this.collection.entityType;

		logger.debug(`setup(): this.entityType → ${this.entityType}`);
        this.headerView = this.options.headerView || this.headerView;
        this.recordView = this.options.recordView || this.recordView;
		logger.debug(`setup(): this.headerView → ${this.headerView}`);
        this.searchView = this.options.searchView || this.searchView;

		logger.debug(`setup(): this.recordView → ${this.recordView}`);
        this.setupHeader();

		logger.debug(`setup(): this.searchView → ${this.searchView}`);
        this.defaultOrderBy = this.defaultOrderBy ?? this.collection.orderBy ?? null;
        this.defaultOrder = this.defaultOrder ?? this.collection.order ?? null;
		logger.debug(`setup(): this.defaultOrderBy → ${this.defaultOrderBy}`);

        this.collection.setOrder(this.defaultOrderBy, this.defaultOrder, true);
		logger.debug(`setup(): this.defaultOrder → ${this.defaultOrder}`);

        if (this.searchPanel) {
            this.setupSearchManager();
        }

        this.setupSorting();

        if (this.searchPanel) {
            this.setupSearchPanel();
        }

        if (this.createButton) {
            this.setupCreateButton();
        }

        if (this._fromAdmin || this._primaryFilter) {
            this.keepCurrentRootUrl = true;
        }

		logger.debug(`setup(): this.keepCurrentRootUrl → ${this.keepCurrentRootUrl}`);
        this.addActionHandler('fullRefresh', () => this.actionFullRefresh());
		logger.info('<<< Exiting setup()');
    }

    protected setupFinal() {
		logger.info('>>> Entering setupFinal()');
        super.setupFinal();

        this.wait(
            this.getHelper().processSetupHandlers(this, 'list')
        );
		logger.info('<<< Exiting setupFinal()');
    }

    /**
     * Set up modes.
     */
    protected setupModes() {
		logger.info('>>> Entering setupModes()');
        this.defaultViewMode = this.options.defaultViewMode ??
            this.getMetadata().get(['clientDefs', this.scope, 'listDefaultViewMode']) ??
            this.defaultViewMode;
			logger.debug(`setupModes(): this.defaultViewMode → ${this.defaultViewMode}`);

        this.viewMode = this.viewMode || this.defaultViewMode;

        const viewModeList = this.options.viewModeList ||
            this.viewModeList ||
            this.getMetadata().get(['clientDefs', this.scope, 'listViewModeList']);
			logger.debug(`setupModes(): this.viewMode → ${this.viewMode}`);
			logger.debug(`setupModes(): viewModeList → ${viewModeList}`);

        if (viewModeList) {
            this.viewModeList = viewModeList;
        } else {
            this.viewModeList = [this.MODE_LIST];
			logger.debug(`setupModes(): this.viewModeList → ${this.viewModeList}`);

            // @todo Mode defs in metadata. Availability is checked in a handler class.

            if (
                this.getMetadata().get(`clientDefs.${this.scope}.kanbanViewMode`) &&
                !this.viewModeList.includes(this.MODE_KANBAN)
            ) {
                const pipelinesHelper = new PipelinesHelper();

                if (
                    !pipelinesHelper.isEnabled(this.scope) ||
                    pipelinesHelper.get(this.scope).length
                ) {
					logger.debug(`setupModes(): pipelinesHelper → ${pipelinesHelper}`);
                    this.viewModeList.push(this.MODE_KANBAN);
                }
            }
        }

        if (this.viewModeList.length > 1) {
            let viewMode = null;
			logger.debug(`setupModes(): viewMode → ${viewMode}`);

            const modeKey = 'listViewMode' + this.scope;
			logger.debug(`setupModes(): modeKey → ${modeKey}`);

            if (this.getStorage().has('state', modeKey)) {
                const storedViewMode = this.getStorage().get('state', modeKey);
				logger.debug(`setupModes(): storedViewMode → ${storedViewMode}`);

                if (storedViewMode && this.viewModeList.includes(storedViewMode)) {
                    viewMode = storedViewMode;
                }
            }

            if (!viewMode) {
                viewMode = this.defaultViewMode;
            }

            this.viewMode = /** @type {string} */viewMode;
			logger.info('<<< Exiting setupModes()');
        }
    }

    /**
     * Set up a header.
     */
    setupHeader() {
		logger.info('>>> Entering setupHeader()');
        this.createView('header', this.headerView, {
            collection: this.collection,
            fullSelector: '#main > .page-header',
            scope: this.scope,
            isXsSingleRow: true,
        });
		logger.info('<<< Exiting setupHeader()');
    }

    /**
     * Set up a create button.
     */
    protected setupCreateButton() {
		logger.info('>>> Entering setupCreateButton()');
        if (this.quickCreate) {
            this.addMenuItem('buttons', {
                action: 'quickCreate',
                iconHtml: '<span class="fas fa-plus fa-sm"></span>',
                text: this.translate('Create ' +  this.scope, 'labels', this.scope),
                style: 'default',
                acl: 'create',
                aclScope: this.entityType ?? this.scope,
                title: 'Ctrl+Space',
            }, true);

            return;
        }

        this.addMenuItem('buttons', {
            link: `#${this.scope}/create`,
            action: 'create',
            iconHtml: '<span class="fas fa-plus fa-sm"></span>',
            text: this.translate('Create ' +  this.scope,  'labels', this.scope),
            style: 'default',
            acl: 'create',
            aclScope: this.entityType ?? this.scope,
            title: 'Ctrl+Space',
        }, true);
		logger.info('<<< Exiting setupCreateButton()');
    }

    /**
     * Set up a search panel.
     *
     * @protected
     */
    protected setupSearchPanel() {
		logger.info('>>> Entering setupSearchPanel()');
        this.createSearchView();
		logger.info('<<< Exiting setupSearchPanel()');
    }

    /**
     * Create a search view.
     */
    protected async createSearchView(): Promise<View> {
		logger.info('>>> Entering createSearchView()');
        const view = await this.createView('search', this.searchView, {
            collection: this.collection,
            fullSelector: '#main > .search-container',
            searchManager: this.searchManager,
            scope: this.scope,
            viewMode: this.viewMode,
            viewModeList: this.viewModeList,
            isWide: true,
            disableSavePreset: !!this._primaryFilter,
            primaryFiltersDisabled: !!this._primaryFilter,
        }) as View;

        this.listenTo(view, 'reset', () => this.resetSorting());

        if (this.viewModeList.length > 1) {
            this.listenTo(view, 'change-view-mode', mode => this.switchViewMode(mode));
        }

		logger.info('<<< Exiting createSearchView()');
        return view;
    }

    /**
     * Switch a view mode.
     *
     * @param mode A mode.
     */
    protected switchViewMode(mode: string) {
		logger.info(`>>> Entering switchViewMode(mode=${mode})`);
        this.clearView('list');
        this.collection.isFetched = false;
        this.collection.reset();
        this.applyStoredSorting();
        this.setViewMode(mode, true);
        this.loadList();
		logger.info(`<<< Exiting switchViewMode(mode=${mode})`);
    }

    /**
     * Set a view mode.
     *
     * @param mode A mode.
     * @param toStore To preserve a mode being set.
     */
    protected setViewMode(mode: string, toStore: boolean = false) {
		logger.info(`>>> Entering setViewMode(mode=${mode},toStore=${toStore})`);
        this.viewMode = mode;

        this.collection.url = this.collectionUrl;
		logger.debug(`setViewMode(mode=${mode},toStore=${toStore}): this.viewMode → ${this.viewMode}`);
        this.collection.maxSize = this.collectionMaxSize;

        if (toStore) {
            const modeKey = 'listViewMode' + this.scope;
			logger.debug(`setViewMode(mode=${mode},toStore=${toStore}): modeKey → ${modeKey}`);

            this.getStorage().set('state', modeKey, mode);
        }

        if (this.searchView && this.getView('search')) {
            this.getSearchView().setViewMode(mode);
        }

        if (this.viewMode === this.MODE_KANBAN) {
            this.setViewModeKanban();

            return;
        }

        const methodName = 'setViewMode' + Utils.upperCaseFirst(this.viewMode);
		logger.debug(`setViewMode(mode=${mode},toStore=${toStore}): methodName → ${methodName}`);

        if ((this as any)[methodName]) {
            (this as any)[methodName]();
        }
		logger.info(`<<< Exiting setViewMode(mode=${mode},toStore=${toStore})`);
    }

    /**
     * Called when the kanban mode is set.
     */
    protected setViewModeKanban() {
		logger.info('>>> Entering setViewModeKanban()');
        this.collection.url = 'Kanban/' + this.scope;
        this.collection.maxSize = this.getConfig().get('recordsPerPageKanban');
        this.collection.resetOrderToDefault();
		logger.info('<<< Exiting setViewModeKanban()');
    }

    /**
     * Reset sorting in a storage.
     */
    protected resetSorting() {
		logger.info('>>> Entering resetSorting()');
        this.getStorage().clear('listSorting', this.scope);
		logger.info('<<< Exiting resetSorting()');
    }

    /**
     * Get default search data.
     *
     */
    protected getSearchDefaultData(): Record<string, any>{
		logger.info('>>> Entering getSearchDefaultData()');
		logger.info('<<< Exiting getSearchDefaultData()');
        return this.getMetadata().get(`clientDefs.${this.scope}.defaultFilterData`);
    }

    /**
     * Set up a search manager.
     */
    protected setupSearchManager() {
		logger.info('>>> Entering setupSearchManager()');
        const collection = this.collection;

        let key = 'list';
		logger.warn(`setupSearchManager(): key → ${key}`);

        if (this._primaryFilter) {
            key += 'Filter' + Utils.upperCaseFirst(this._primaryFilter);
        }

        const searchManager = new SearchManager(collection, {
            storageKey: key,
            defaultData: this.getSearchDefaultData(),
            scope: this.scope,
        });

		logger.debug(`setupSearchManager(): searchManager → ${searchManager}`);
        searchManager.loadStored();

        if (this._primaryFilter) {
            searchManager.clearPreset();
            searchManager.setPrimary(this._primaryFilter);
        }

        collection.where = searchManager.getWhere();

        this.searchManager = searchManager;
		logger.debug(`setupSearchManager(): this.searchManager → ${this.searchManager}`);
    }

    /**
     * Set up sorting.
     */
    protected setupSorting() {
		logger.info('>>> Entering setupSorting()');
        if (!this.searchPanel) {
            return;
        }

        this.applyStoredSorting();
		logger.info('<<< Exiting setupSorting()');
    }

    /**
     * Apply stored sorting.
     */
    protected applyStoredSorting() {
		logger.info('>>> Entering applyStoredSorting()');
        const sortingParams = this.getStorage().get('listSorting', this.scope) || {};

		logger.debug(`applyStoredSorting(): sortingParams → ${sortingParams}`);
        if ('orderBy' in sortingParams) {
            this.collection.orderBy = sortingParams.orderBy;
        }

        if ('order' in sortingParams) {
            this.collection.order = sortingParams.order;
			logger.info('<<< Exiting applyStoredSorting()');
        }
    }

    protected getSearchView(): SearchView {
		logger.info('>>> Entering getSearchView()');
		logger.info('<<< Exiting getSearchView()');
        return this.getView('search') as SearchView;
    }

    protected getRecordView(): View {
		logger.info('>>> Entering getRecordView()');
		logger.info('<<< Exiting getRecordView()');
        return this.getView('list') as View;
    }

    /**
     * Get a record view name.
     */
    private getRecordViewName(): string {
		logger.info('>>> Entering getRecordViewName()');
        let viewName = this.getMetadata().get(['clientDefs', this.scope, 'recordViews', this.viewMode]);

		logger.debug(`getRecordViewName(): viewName → ${viewName}`);
        if (viewName) {
            return viewName;
        }

        if (this.viewMode === this.MODE_LIST) {
            return this.recordView;
        }

        if (this.viewMode === this.MODE_KANBAN) {
            return this.recordKanbanView;
        }

        const propertyName = 'record' + Utils.upperCaseFirst(this.viewMode) + 'View';
		logger.debug(`getRecordViewName(): propertyName → ${propertyName}`);

        viewName = (this as any)[propertyName];

        if (!viewName) {
            throw new Error("No record view.");
        }

		logger.info('<<< Exiting getRecordViewName()');
        return viewName;
    }

    cancelRender() {
		logger.info('>>> Entering cancelRender()');
        if (this.hasView('list')) {
            this.getRecordView();

            if (this.getRecordView().isBeingRendered()) {
                this.getRecordView().cancelRender();
            }
        }

        super.cancelRender();
		logger.info('<<< Exiting cancelRender()');
    }

    protected afterRender() {
		logger.info('>>> Entering afterRender()');
        Ui.notify();

        if (!this.hasView('list')) {
            this.loadList();
        }

        // noinspection JSUnresolvedReference
        this.$el.get(0)?.focus({preventScroll: true});
		logger.info('<<< Exiting afterRender()');
    }

    /**
     * Load a record list view.
     */
    protected loadList() {
		logger.info('>>> Entering loadList()');
        if ('isFetched' in this.collection && this.collection.isFetched) {
            this.createListRecordView(false);

            return;
        }

        Ui.notifyWait();

        this.createListRecordView(true);
		logger.info('<<< Exiting loadList()');
    }

    /**
     * Prepare record view options. Options can be modified in an extended method.
     *
     * @param options Options
     */
    protected prepareRecordViewOptions(options: Record<string, any>) {
		logger.info(`>>> Entering prepareRecordViewOptions(options=${options})`);
        // noinspection BadExpressionStatementJS
        options;
		logger.info(`<<< Exiting prepareRecordViewOptions(options=${options})`);
    }

    /**
     * Create a record list view.
     *
     * @param fetch To fetch after creation.
     */
    protected async createListRecordView(fetch: boolean = false): Promise<ListRecordView> {
		logger.info(`>>> Entering createListRecordView(fetch=${fetch})`);
        const o = {
            collection: this.collection,
            selector: '.list-container',
            scope: this.scope,
            skipBuildRows: true,
            shortcutKeysEnabled: true,
            forceDisplayTopBar: true,
            additionalRowActionList: this.getMetadata().get(`clientDefs.${this.scope}.rowActionList`),
            settingsEnabled: true,
            forceSettings: this.getMetadata().get(`clientDefs.${this.scope}.forceListViewSettings`),
        } as any; // @todo Add type.

        if (this.getHelper().isXsScreen()) {
            o.type = 'listSmall';
			logger.debug(`createListRecordView(fetch=${fetch}): o.type → ${o.type}`);
        }

		logger.debug(`createListRecordView(fetch=${fetch}): o.keepCurrentRootUrl → ${o.keepCurrentRootUrl}`);
		logger.debug(`createListRecordView(fetch=${fetch}): o.pagination → ${o.pagination}`);
        this.optionsToPass.forEach(option => {
            o[option] = this.options[option];
        });

        if (this.keepCurrentRootUrl) {
            o.keepCurrentRootUrl = true;
        }

        if (
            this.getConfig().get('listPagination') ||
            this.getMetadata().get(['clientDefs', this.scope, 'listPagination'])
        ) {
            o.pagination = true;
        }

        o.rootData = this.rootData;

        this.prepareRecordViewOptions(o);

        const listViewName = this.getRecordViewName();
		logger.debug(`createListRecordView(fetch=${fetch}): listViewName → ${listViewName}`);

        const promise = this.createView<ListRecordView>('list', listViewName, o).then(async (view) => {
            if (!this.hasParentView()) {
                view.undelegateEvents();

                return view;
            }

            this.listenTo(view, 'after:paginate', () => window.scrollTo({top: 0}));
            this.listenTo(view, 'sort', () => window.scrollTo({top: 0}));

            this.listenToOnce(view, 'after:render', () => {
                if (!this.hasParentView()) {
                    view.undelegateEvents();

                    this.clearView('list');
                }
            });

            if (!fetch) {
                Ui.notify();
            }

            if (this.searchPanel && this.scope) {
                this.listenTo(view, 'sort', o => {
                    this.getStorage().set('listSorting', this.scope, o);
                });
            }

            if (!fetch) {
                await view.render();

                return view;
            }

            const selectAttributes = await view.getSelectAttributeList();
			logger.debug(`createListRecordView(fetch=${fetch}): selectAttributes → ${selectAttributes}`);

            if (this.options.mediator && this.options.mediator.abort) {
                return view;
            }

            if (selectAttributes) {
                this.collection.data.select = selectAttributes.join(',');
            }

            Ui.notifyWait();

            await this.collection.fetch({main: true});
			const _start_createListRecordView_609 = Date.now();
			logger.debug(`createListRecordView(fetch=${fetch}): API call took ${Date.now() - _start_createListRecordView_609} ms`);

            Ui.notify();

		logger.debug(`createListRecordView(fetch=${fetch}): promise → ${promise}`);
		logger.info(`<<< Exiting createListRecordView(fetch=${fetch})`);
            return view;
        });

        return promise as Promise<ListRecordView>;
    }

    getHeader(): string {
		logger.info('>>> Entering getHeader()');
        if (this._fromAdmin) {
            const root = document.createElement('a');
            root.href = '#Admin';
			logger.debug(`getHeader(): root.href → ${root.href}`);
            root.textContent = this.translate('Administration', 'labels', 'Admin');
            root.style.userSelect = 'none';

            const scope = document.createElement('span');
			logger.debug(`getHeader(): scope → ${scope}`);
            scope.textContent = this.getLanguage().translate(this.scope, 'scopeNamesPlural');
            scope.dataset.action = 'fullRefresh';
            scope.style.cursor = 'pointer';
            scope.style.userSelect = 'none';

            return this.buildHeaderHtml([root, scope]);
        }

        const root = document.createElement('span');
		logger.warn(`getHeader(): root → ${root}`);
        root.textContent = this.getLanguage().translate(this.scope, 'scopeNamesPlural');

        root.title = this.translate('clickToRefresh', 'messages');
        root.dataset.action = 'fullRefresh';
        root.style.cursor = 'pointer';
        root.style.userSelect = 'none';

        const iconHtml = this.getHeaderIconHtml();
		logger.debug(`getHeader(): iconHtml → ${iconHtml}`);

        if (iconHtml) {
            root.insertAdjacentHTML('afterbegin', iconHtml);
        }

        if (this._primaryFilter) {
            const label = this.translate(this._primaryFilter, 'presetFilters', this.entityType);
			logger.debug(`getHeader(): label → ${label}`);

            // noinspection SpellCheckingInspection
            root.insertAdjacentHTML('beforeend', ' · ' + label);
        }

		logger.info('<<< Exiting getHeader()');
        return this.buildHeaderHtml([root]);
    }

    updatePageTitle() {
		logger.info('>>> Entering updatePageTitle()');
        this.setPageTitle(this.getLanguage().translate(this.scope, 'scopeNamesPlural'));
		logger.info('<<< Exiting updatePageTitle()');
    }

    /**
     * Create attributes for an entity being created.
     */
    getCreateAttributes(): Record<string, unknown> | null {
		logger.info('>>> Entering getCreateAttributes()');
		logger.info('<<< Exiting getCreateAttributes()');
        return null;
    }

    /**
     * Prepare return dispatch parameters to pass to a view when creating a record.
     * To pass some data to restore when returning to the list view.
     *
     * Example:
     * ```
     * params.options.categoryId = this.currentCategoryId;
     * params.options.categoryName = this.currentCategoryName;
     * ```
     *
     * @param params Parameters to be modified.
     * Unset `controller` if bypass return dispatching (to force to come back to the `returnUrl`).
     */
    protected prepareCreateReturnDispatchParams(
        params: {
            controller?: string;
            action?: string| null;
            options?: Record<string, any> & {isReturn?: boolean};
        }
    ) {
		logger.info(`>>> Entering prepareCreateReturnDispatchParams(params=${params})`);
        // noinspection BadExpressionStatementJS
        params;
		logger.info(`<<< Exiting prepareCreateReturnDispatchParams(params=${params})`);
    }

    /**
     * Action `quickCreate`.
     */
    protected actionQuickCreate(
        data?: Record<string, any> & {focusForCreate?: boolean},
    ): Promise<EditModalView> {
		logger.info(`>>> Entering actionQuickCreate(data=${data})`);
        data = data ?? {};

		logger.debug(`actionQuickCreate(data=${data}): data → ${data}`);
        const attributes = this.getCreateAttributes() || {};
		logger.debug(`actionQuickCreate(data=${data}): attributes → ${attributes}`);

        const returnDispatchParams = {
            controller: this.scope,
            action: null,
            options: {isReturn: true},
        };

        this.prepareCreateReturnDispatchParams(returnDispatchParams);

        const helper = new RecordModal();

		const _start_actionQuickCreate_781 = Date.now();
		logger.debug(`actionQuickCreate(data=${data}): API call took ${Date.now() - _start_actionQuickCreate_781} ms`);
		logger.info(`<<< Exiting actionQuickCreate(data=${data})`);
        return helper.showCreate(this, {
            entityType: this.scope,
            attributes: attributes,
            rootUrl: this.keepCurrentRootUrl ? this.getRouter().getCurrentUrl() : undefined,
            focusForCreate: data.focusForCreate,
            returnUrl: this.getRouter().getCurrentUrl(),
            returnDispatchParams: returnDispatchParams,
            afterSave: () => {
                this.collection.fetch()
            },
        });
    }

    /**
     * Action 'create'.
     */
    protected actionCreate(data?: Record<string, any>) {
		logger.info(`>>> Entering actionCreate(data=${data})`);
        data = data || {};

		logger.debug(`actionCreate(data=${data}): data → ${data}`);
        const router = this.getRouter();
		logger.debug(`actionCreate(data=${data}): router → ${router}`);

        const url = '#' + this.scope + '/create';
		logger.debug(`actionCreate(data=${data}): url → ${url}`);
        const attributes = this.getCreateAttributes() || {};
		logger.debug(`actionCreate(data=${data}): attributes → ${attributes}`);

        let options = {attributes: attributes} as any;
		logger.debug(`actionCreate(data=${data}): options.focusForCreate → ${options.focusForCreate}`);

        if (this.keepCurrentRootUrl) {
            options.rootUrl = this.getRouter().getCurrentUrl();
        }

        if (data.focusForCreate) {
            options.focusForCreate = true;
        }

        const returnDispatchParams = {
            controller: this.scope,
            action: null,
            options: {isReturn: true},
        };

        this.prepareCreateReturnDispatchParams(returnDispatchParams);

        options = {
            ...options,
            returnUrl: this.getRouter().getCurrentUrl(),
            returnDispatchParams: returnDispatchParams,
        };

        router.navigate(url, {trigger: false});
        router.dispatch(this.scope, 'create', options);
		logger.info(`<<< Exiting actionCreate(data=${data})`);
    }

    /**
     * Whether the view is actual to be reused.
     */
    isActualForReuse(): boolean {
		logger.info('>>> Entering isActualForReuse()');
		logger.info('<<< Exiting isActualForReuse()');
        return 'isFetched' in this.collection && this.collection.isFetched;
    }

    protected handleShortcutKeyCtrlSpace(event: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyCtrlSpace(event=${event})`);
        if (!this.createButton) {
            return;
        }

        if (!this.getAcl().checkScope(this.scope, 'create')) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        if (this.quickCreate) {
            this.actionQuickCreate({focusForCreate: true});

            return;
        }

        this.actionCreate({focusForCreate: true});
		logger.info(`<<< Exiting handleShortcutKeyCtrlSpace(event=${event})`);
    }

    protected handleShortcutKeyCtrlSlash(event: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyCtrlSlash(event=${event})`);
        if (!this.searchPanel) {
            return;
        }

        const $search = this.$el.find('input.text-filter').first();

        if (!$search.length) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        $search.focus();
		logger.info(`<<< Exiting handleShortcutKeyCtrlSlash(event=${event})`);
    }

    protected handleShortcutKeyCtrlComma(event: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyCtrlComma(event=${event})`);
        // noinspection BadExpressionStatementJS
        event;

        if (!this.getSearchView()) {
            return;
        }

        this.getSearchView().selectPreviousPreset();
		logger.info(`<<< Exiting handleShortcutKeyCtrlComma(event=${event})`);
    }

    protected handleShortcutKeyCtrlPeriod(event: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyCtrlPeriod(event=${event})`);
        // noinspection BadExpressionStatementJS
        event;

        if (!this.getSearchView()) {
            return;
        }

        this.getSearchView().selectNextPreset();
		logger.info(`<<< Exiting handleShortcutKeyCtrlPeriod(event=${event})`);
    }

    protected handleShortcutKeyControlArrowLeft(event: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyControlArrowLeft(event=${event})`);
        if (Utils.isKeyEventInTextInput(event)) {
            return;
        }

        this.getRecordView().trigger('request-page', 'previous');
		logger.info(`<<< Exiting handleShortcutKeyControlArrowLeft(event=${event})`);
    }

    protected handleShortcutKeyControlArrowRight(event: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyControlArrowRight(event=${event})`);
        if (Utils.isKeyEventInTextInput(event)) {
            return;
        }

        this.getRecordView().trigger('request-page', 'next');
		logger.info(`<<< Exiting handleShortcutKeyControlArrowRight(event=${event})`);
    }

    protected async actionFullRefresh() {
		logger.info('>>> Entering actionFullRefresh()');
        Ui.notifyWait();

		const _start_actionFullRefresh_933 = Date.now();
        await this.collection.fetch();

		logger.debug(`actionFullRefresh(): API call took ${Date.now() - _start_actionFullRefresh_933} ms`);
        Ui.notify();
		logger.info('<<< Exiting actionFullRefresh()');
    }
}

export default ListView;
