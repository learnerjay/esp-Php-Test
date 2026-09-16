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
import CreateRelatedHelper from 'helpers/record/create-related';
import Collection from 'collection';
import type Model from 'model';
import SearchView from 'views/record/search';
import ListRecordView from 'views/record/list';
import Ui from 'ui';
import Ajax from 'ajax';
import EditModalView from 'views/modals/edit';
import Utils from 'utils';
const logger = console;

export interface ListRelatedViewSchema {
    collection: Collection;
    model: Model;
    options: ListRelatedViewOptions;
}

export interface ListRelatedViewOptions extends MainViewOptions {
    link: string;
    defaultViewMode?: string;
    params?: Record<string, any> & {
        rootUrl?: string;
        primaryFilter?: string | null;
        fromAdmin?: boolean;
    };
}

/**
 * A list-related view.
 */
class ListRelatedView<S extends ListRelatedViewSchema = ListRelatedViewSchema> extends MainView<S> {

    protected template = 'list'

    name: string = 'ListRelated'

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
     * Has a search panel.
     */
    protected searchPanel: boolean = true

    /**
     * A search manager.
     */
    protected searchManager: SearchManager | null = null

    optionsToPass: string[] = []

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

    private rowActionsView: string = 'views/record/row-actions/relationship'

    /**
     * A create button.
     *
     */
    protected createButton = true

    protected unlinkDisabled = false

    protected filtersDisabled = false

    private nameAttribute: string

    /**
     * Disable select-all-result.
     *
     */
    protected allResultDisabled = false

    protected entityType: string

    protected link: string

    private panelDefs: Record<string, any> & {
        filterList?: any[];
    }

    private collectionUrl: string | null

    private collectionMaxSize: number

    private foreignScope: string

    protected defaultOrderBy: string | null

    protected defaultOrder: 'asc' | 'desc' | boolean | null

    protected shortcutKeys: (Record<string, (event: KeyboardEvent) => void>) | null = {
        'Control+Space': function (this: ListRelatedView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlSpace(e);
        },
        'Control+Slash': function (this: ListRelatedView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlSlash(e);
        },
        'Control+Comma': function (this: ListRelatedView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlComma(e);
        },
        'Control+Period': function (this: ListRelatedView, e: KeyboardEvent) {
            this.handleShortcutKeyCtrlPeriod(e);
        },
    }

    protected readonly rootLinkDisabled: boolean

    protected setup() {
		logger.info('>>> Entering setup()');
        if (!this.options.link) {
            console.error(`Link not passed.`);
            throw new Error();
        }

        this.link = this.options.link;

		logger.debug(`setup(): this.link → ${this.link}`);
        if (!this.model) {
            console.error(`Model not passed.`);
            throw new Error();
        }

        if (!this.collection) {
            console.error(`Collection not passed.`);
            throw new Error();
        }

        this.rootUrl = this.options.rootUrl ?? this.options.params?.rootUrl ?? `#${this.scope}`;

		logger.debug(`setup(): this.rootUrl → ${this.rootUrl}`);
        this.nameAttribute = this.getMetadata().get(`clientDefs.${this.scope}.nameAttribute`) ?? 'name';
        this.panelDefs = this.getMetadata().get(['clientDefs', this.scope, 'relationshipPanels', this.link]) ?? {};

        if (this.panelDefs.fullFormDisabled) {
            console.error(`Full-form disabled.`);

            throw new Error();
        }

        this.collection.maxSize = this.getConfig().get('recordsPerPage') || this.collection.maxSize;
        this.collectionUrl = this.collection.url;
        this.collectionMaxSize = this.collection.maxSize;
		logger.debug(`setup(): this.collectionUrl → ${this.collectionUrl}`);

        if (this.panelDefs.primaryFilter) {
			logger.debug(`setup(): this.collectionMaxSize → ${this.collectionMaxSize}`);
            this.collection.data.primaryFilter = this.panelDefs.primaryFilter;
        }

        if (!this.collection.entityType) {
            console.error(`Not foreign entity type.`);

            throw new Error();
        }

        this.foreignScope = this.collection.entityType;

		logger.debug(`setup(): this.foreignScope → ${this.foreignScope}`);
        this.setupModes();
        this.setViewMode(this.viewMode);

        if (this.getMetadata().get(['clientDefs', this.foreignScope, 'searchPanelDisabled'])) {
            this.searchPanel = false;
        }

        if (
            this.getUser().isPortal() &&
            this.getMetadata().get(['clientDefs', this.foreignScope, 'searchPanelInPortalDisabled'])
        ) {
            this.searchPanel = false;
			logger.debug(`setup(): this.searchPanel → ${this.searchPanel}`);
        }

        if (this.getMetadata().get(['clientDefs', this.foreignScope, 'createDisabled'])) {
            this.createButton = false;
        }

		logger.debug(`setup(): this.createButton → ${this.createButton}`);
        // noinspection JSUnresolvedReference
        if (
            this.panelDefs.create === false ||
            this.panelDefs.createDisabled ||
            this.panelDefs.createAction
        ) {
            this.createButton = false;
        }

        this.entityType = this.collection.entityType;

		logger.debug(`setup(): this.entityType → ${this.entityType}`);
        this.headerView = this.options.headerView || this.headerView;
        this.recordView = this.options.recordView || this.recordView;
		logger.debug(`setup(): this.headerView → ${this.headerView}`);
        this.searchView = this.options.searchView || this.searchView;

		logger.debug(`setup(): this.recordView → ${this.recordView}`);
        this.setupHeader();

		logger.debug(`setup(): this.searchView → ${this.searchView}`);
        this.defaultOrderBy = this.panelDefs.orderBy || this.collection.orderBy;
        this.defaultOrder = this.panelDefs.orderDirection || this.collection.order;
		logger.debug(`setup(): this.defaultOrderBy → ${this.defaultOrderBy}`);

        if (this.panelDefs.orderBy && !this.panelDefs.orderDirection) {
            this.defaultOrder = 'asc';
			logger.debug(`setup(): this.defaultOrder → ${this.defaultOrder}`);
        }

        this.collection.setOrder(this.defaultOrderBy, this.defaultOrder, true);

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

        if (this.options.params && this.options.params.fromAdmin) {
            this.keepCurrentRootUrl = true;
        }

        this.wait(
            this.getHelper().processSetupHandlers(this, 'list')
        );

		logger.debug(`setup(): this.keepCurrentRootUrl → ${this.keepCurrentRootUrl}`);
        this.addActionHandler('fullRefresh', () => this.actionFullRefresh());
        this.addActionHandler('removeRelated',
            (_e, target) => this.actionRemoveRelated({id: target.dataset.id as string}));
			logger.info('<<< Exiting setup()');
    }

    /**
     * Set up modes.
     */
    protected setupModes() {
		logger.info('>>> Entering setupModes()');
        this.defaultViewMode = this.options.defaultViewMode ??
            this.getMetadata().get(['clientDefs', this.foreignScope, 'listRelatedDefaultViewMode']) ??
            this.defaultViewMode;
			logger.debug(`setupModes(): this.defaultViewMode → ${this.defaultViewMode}`);

        this.viewMode = this.viewMode || this.defaultViewMode;

        const viewModeList = this.options.viewModeList ||
            this.viewModeList ||
            this.getMetadata().get(['clientDefs', this.foreignScope, 'listRelatedViewModeList']);
			logger.debug(`setupModes(): this.viewMode → ${this.viewMode}`);
			logger.debug(`setupModes(): viewModeList → ${viewModeList}`);

        this.viewModeList = viewModeList ? viewModeList : [this.MODE_LIST];

		logger.debug(`setupModes(): this.viewModeList → ${this.viewModeList}`);
        if (this.viewModeList.length > 1) {
            let viewMode = null;
			logger.debug(`setupModes(): viewMode → ${viewMode}`);

            const modeKey = 'listRelatedViewMode' + this.scope + this.link;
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

            this.viewMode = viewMode;
			logger.info('<<< Exiting setupModes()');
        }
    }

    /**
     * Set up a header.
     */
    protected setupHeader() {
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
        this.addMenuItem('buttons', {
            action: 'quickCreate',
            iconHtml: '<span class="fas fa-plus fa-sm"></span>',
            text: this.translate('Create ' + this.foreignScope, 'labels', this.foreignScope),
            style: 'default',
            acl: 'create',
            aclScope: this.foreignScope,
            title: 'Ctrl+Space',
        });
		logger.info('<<< Exiting setupCreateButton()');
    }

    /**
     * Set up a search panel.
     */
    protected setupSearchPanel() {
		logger.info('>>> Entering setupSearchPanel()');
        this.createSearchView();
		logger.info('<<< Exiting setupSearchPanel()');
    }

    /**
     * Create a search view.
     *
     */
    protected async createSearchView(): Promise<SearchView> {
		logger.info('>>> Entering createSearchView()');
        let filterList = Utils
            .clone(this.getMetadata().get(['clientDefs', this.foreignScope, 'filterList']) || []) as any[];

        if (this.panelDefs.filterList) {
            this.panelDefs.filterList.forEach(item1 => {
                let isFound = false;
				logger.debug(`createSearchView(): isFound → ${isFound}`);
                const name1 = item1.name || item1;

                if (!name1 || name1 === 'all') {
                    return;
                }

                filterList.forEach(item2 => {
                    const name2 = item2.name || item2;

                    if (name1 === name2) {
                        isFound = true;
                    }
                });

                if (!isFound) {
                    filterList.push(item1);
                }
            });
        }

        if (this.filtersDisabled) {
            filterList = [];
			logger.debug(`createSearchView(): filterList → ${filterList}`);
        }

        const view = await this.createView<SearchView>('search', this.searchView, {
            collection: this.collection,
            fullSelector: '#main > .search-container',
            searchManager: this.searchManager,
            scope: this.foreignScope,
            viewMode: this.viewMode,
            viewModeList: this.viewModeList,
            isWide: true,
            filterList: filterList,
        });

        if (this.viewModeList.length > 1) {
            this.listenTo(view, 'change-view-mode', mode => this.switchViewMode(mode));
        }

		logger.info('<<< Exiting createSearchView()');
        return view;
    }

    /**
     * Switch a view mode.
     *
     * @param {string} mode
     */
    private switchViewMode(mode: string) {
		logger.info(`>>> Entering switchViewMode(mode=${mode})`);
        this.clearView('list');
        this.collection.isFetched = false;
        this.collection.reset();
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
            const modeKey = 'listViewMode' + this.scope + this.link;
			logger.debug(`setViewMode(mode=${mode},toStore=${toStore}): modeKey → ${modeKey}`);

            this.getStorage().set('state', modeKey, mode);
        }

        if (this.searchView && this.getView('search')) {
            this.getSearchView().setViewMode(mode);
        }

        const methodName = 'setViewMode' + Utils.upperCaseFirst(this.viewMode);
		logger.debug(`setViewMode(mode=${mode},toStore=${toStore}): methodName → ${methodName}`);

        // @ts-ignore
        if (this[methodName]) {
            // @ts-ignore
            this[methodName]();
			logger.info(`<<< Exiting setViewMode(mode=${mode},toStore=${toStore})`);
        }
    }

    /**
     * Set up a search manager.
     */
    setupSearchManager() {
		logger.info('>>> Entering setupSearchManager()');
        const collection = this.collection;

        const searchManager = new SearchManager(collection, {
            scope: this.foreignScope,
        });

		logger.debug(`setupSearchManager(): searchManager → ${searchManager}`);
        if (this.panelDefs.primaryFilter) {
            searchManager.setPrimary(this.panelDefs.primaryFilter);
        }

        collection.where = searchManager.getWhere();

        this.searchManager = searchManager;
		logger.debug(`setupSearchManager(): this.searchManager → ${this.searchManager}`);
    }

    /**
     * Set up sorting.
     */
    setupSorting() {}

    protected getSearchView(): SearchView {
		logger.info('>>> Entering getSearchView()');
		logger.info('<<< Exiting getSearchView()');
        return this.getView<SearchView>('search') as SearchView;
    }

    protected getRecordView(): ListRecordView {
		logger.info('>>> Entering getRecordView()');
		logger.info('<<< Exiting getRecordView()');
        return this.getView<ListRecordView>('list') as ListRecordView;
    }

    /**
     * Get a record view name.
     */
    protected getRecordViewName(): string {
		logger.info('>>> Entering getRecordViewName()');
        if (this.viewMode === this.MODE_LIST) {
            return this.panelDefs.recordListView ??
                this.getMetadata().get(['clientDefs', this.foreignScope, 'recordViews', this.MODE_LIST]) ??
                this.recordView;
        }

        const propertyName = 'record' + Utils.upperCaseFirst(this.viewMode) + 'View';
		logger.debug(`getRecordViewName(): propertyName → ${propertyName}`);

		logger.info('<<< Exiting getRecordViewName()');
        return this.getMetadata().get(['clientDefs', this.foreignScope, 'recordViews', this.viewMode]) ||
            // @ts-ignore
            this[propertyName];
    }

    protected afterRender() {
		logger.info('>>> Entering afterRender()');
        Ui.notify();

        if (!this.hasView('list')) {
            this.loadList();
        }

        // noinspection JSUnresolvedReference
        this.$el.get(0).focus({preventScroll: true});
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
        let o = {
            collection: this.collection,
            selector: '.list-container',
            scope: this.foreignScope,
            skipBuildRows: true,
            shortcutKeysEnabled: true,
        } as Record<string, unknown>;

        this.optionsToPass.forEach(option => {
            o[option] = this.options[option];
        });

		logger.debug(`createListRecordView(fetch=${fetch}): o.layoutName → ${o.layoutName}`);
		logger.debug(`createListRecordView(fetch=${fetch}): o.rowActionsView → ${o.rowActionsView}`);
		logger.debug(`createListRecordView(fetch=${fetch}): o.pagination → ${o.pagination}`);
        if (this.keepCurrentRootUrl) {
            o.keepCurrentRootUrl = true;
        }

		logger.debug(`createListRecordView(fetch=${fetch}): o.type → ${o.type}`);
		logger.debug(`createListRecordView(fetch=${fetch}): o.forceAllResultSelectable → ${o.forceAllResultSelectable}`);
		logger.debug(`createListRecordView(fetch=${fetch}): o.allResultWhereItem → ${o.allResultWhereItem}`);
        if (this.panelDefs.layout && typeof this.panelDefs.layout === 'string') {
            o.layoutName = this.panelDefs.layout;
        }

        o.rowActionsView = this.panelDefs.readOnly ? false :
            (this.panelDefs.rowActionsView || this.rowActionsView);

        if (
            this.getConfig().get('listPagination') ||
            this.getMetadata().get(['clientDefs', this.foreignScope, 'listPagination'])
        ) {
            o.pagination = true;
        }

        const unlinkDisabled = this.panelDefs.unlinkDisabled ||
            this.unlinkDisabled ||
            (this.link && this.model.getLinkParam(this.link, 'readOnly'));

        const massUnlinkDisabled = this.panelDefs.massUnlinkDisabled || unlinkDisabled;

        o = {
            unlinkMassAction: !massUnlinkDisabled,
            skipBuildRows: true,
            buttonsDisabled: true,
            forceDisplayTopBar: true,
            rowActionsOptions:  {
                unlinkDisabled: unlinkDisabled,
                editDisabled: this.panelDefs.editDisabled,
                removeDisabled: this.panelDefs.removeDisabled,
            },
            additionalRowActionList: this.panelDefs.rowActionList,
            ...o,
            settingsEnabled: true,
            removeDisabled: this.panelDefs.removeDisabled,
        } as Record<string, unknown>;

        if (this.getHelper().isXsScreen()) {
            o.type = 'listSmall';
        }

        const foreignLink = this.model.getLinkParam(this.link, 'foreign');
		logger.debug(`createListRecordView(fetch=${fetch}): foreignLink → ${foreignLink}`);

        if (!this.allResultDisabled && !this.panelDefs.allResultDisabled && foreignLink) {
            o.forceAllResultSelectable = true;

            o.allResultWhereItem = {
                type: 'linkedWith',
                attribute: foreignLink,
                value: [this.model.id],
            };
        }

        this.prepareRecordViewOptions(o);

        const listViewName = this.getRecordViewName();
		logger.debug(`createListRecordView(fetch=${fetch}): listViewName → ${listViewName}`);

        const promise = this.createView<ListRecordView>('list', listViewName, o).then(async view => {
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
			const _start_createListRecordView_545 = Date.now();
			logger.debug(`createListRecordView(fetch=${fetch}): API call took ${Date.now() - _start_createListRecordView_545} ms`);

            Ui.notify();

		logger.debug(`createListRecordView(fetch=${fetch}): promise → ${promise}`);
		logger.info(`<<< Exiting createListRecordView(fetch=${fetch})`);
            return view;
        });

        return promise as Promise<ListRecordView>;
    }

    /**
     * A quick-create action.
     */
    protected async actionQuickCreate(
        data?: {focusForCreate?: boolean},
    ): Promise<EditModalView> {
	logger.info(`>>> Entering actionQuickCreate(data=${data})`);

        data = data ?? {};

		logger.debug(`actionQuickCreate(data=${data}): data → ${data}`);
        const link = this.link;

        const helper = new CreateRelatedHelper(this);

		const _start_actionQuickCreate_667 = Date.now();
		logger.debug(`actionQuickCreate(data=${data}): API call took ${Date.now() - _start_actionQuickCreate_667} ms`);
        return helper.process(this.model, link, {
            focusForCreate: data.focusForCreate,
            afterSave: () => {
                this.collection.fetch()
            },
        });
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * An `unlink-related` action.
     */
    protected async actionUnlinkRelated(data: {id: string}) {
		logger.info(`>>> Entering actionUnlinkRelated(data=${data})`);
        const id = data.id;

        await this.confirm({
            message: this.translate('unlinkRecordConfirmation', 'messages'),
            confirmText: this.translate('Unlink'),
        })

		const _start_actionUnlinkRelated_689 = Date.now();
		logger.debug(`actionUnlinkRelated(data=${data}): id → ${id}`);
        Ui.notifyWait();

        await Ajax.deleteRequest(this.collection.url as string, {id: id})

        Ui.success(this.translate('Unlinked'));

        this.collection.fetch();

		logger.debug(`actionUnlinkRelated(data=${data}): API call took ${Date.now() - _start_actionUnlinkRelated_689} ms`);
        this.model.trigger('after:unrelate');
        this.model.trigger(`after:unrelate:${this.link}`);
		logger.info(`<<< Exiting actionUnlinkRelated(data=${data})`);
    }

    getHeader() {
		logger.info('>>> Entering getHeader()');
        const name = this.model.attributes[this.nameAttribute] || this.model.id;

		logger.debug(`getHeader(): name → ${name}`);
        const recordUrl = `#${this.scope}/view/${this.model.id}`;

        const title = document.createElement('a');
		logger.debug(`getHeader(): title → ${title}`);
		logger.debug(`getHeader(): title.textContent → ${title.textContent}`);
        title.href = recordUrl;
		logger.debug(`getHeader(): title.href → ${title.href}`);
        title.classList.add('font-size-flexible', 'title');
        title.textContent = name;
        title.style.userSelect = 'none';

        if (this.model.attributes.deleted) {
            title.style.textDecoration = 'line-through';
        }

        const scopeLabel = this.getLanguage().translate(this.scope, 'scopeNamesPlural');
		logger.debug(`getHeader(): scopeLabel → ${scopeLabel}`);

        let root = document.createElement('span');
		logger.warn(`getHeader(): root → ${root}`);
        root.textContent = scopeLabel;
		logger.debug(`getHeader(): root.textContent → ${root.textContent}`);
        root.style.userSelect = 'none';

        if (!this.rootLinkDisabled) {
            const a = document.createElement('a');
			logger.debug(`getHeader(): a → ${a}`);
			logger.debug(`getHeader(): a.href → ${a.href}`);
			logger.debug(`getHeader(): a.text → ${a.text}`);

            if (this.rootUrl) {
                a.href = this.rootUrl;
            }

            a.classList.add('action');
            a.dataset.action = 'navigateToRoot';
            a.text = scopeLabel;

            root = document.createElement('span');
            root.style.userSelect = 'none';
            root.append(a);
        }

        const iconHtml = this.getHeaderIconHtml();
		logger.debug(`getHeader(): iconHtml → ${iconHtml}`);

        if (iconHtml) {
            root.insertAdjacentHTML('afterbegin', iconHtml);
        }

        const link = document.createElement('span');
		logger.debug(`getHeader(): link → ${link}`);
        link.textContent = this.translate(this.link, 'links', this.scope);

        link.title = this.translate('clickToRefresh', 'messages');
        link.dataset.action = 'fullRefresh';
        link.style.cursor = 'pointer';
        link.style.userSelect = 'none';

		logger.info('<<< Exiting getHeader()');
        return this.buildHeaderHtml([
            root,
            title,
            link,
        ]);
    }

    updatePageTitle() {
		logger.info('>>> Entering updatePageTitle()');
        this.setPageTitle(this.getLanguage().translate(this.link, 'links', this.scope));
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

    protected handleShortcutKeyCtrlSpace(e: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyCtrlSpace(e=${e})`);
        if (!this.createButton) {
            return;
        }

        if (!this.getAcl().checkScope(this.foreignScope, 'create')) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();


        this.actionQuickCreate({focusForCreate: true});
		logger.info(`<<< Exiting handleShortcutKeyCtrlSpace(e=${e})`);
    }

    protected handleShortcutKeyCtrlSlash(e: KeyboardEvent) {
		logger.info(`>>> Entering handleShortcutKeyCtrlSlash(e=${e})`);
        if (!this.searchPanel) {
            return;
        }

        const $search = this.$el.find('input.text-filter').first();

        if (!$search.length) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        $search.focus();
		logger.info(`<<< Exiting handleShortcutKeyCtrlSlash(e=${e})`);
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

    protected async actionFullRefresh() {
		logger.info('>>> Entering actionFullRefresh()');
        Ui.notifyWait();

		const _start_actionFullRefresh_833 = Date.now();
        await this.collection.fetch();

		logger.debug(`actionFullRefresh(): API call took ${Date.now() - _start_actionFullRefresh_833} ms`);
        Ui.notify();
		logger.info('<<< Exiting actionFullRefresh()');
    }

    protected async actionRemoveRelated(data: {id: string}): Promise<void> {
		logger.info(`>>> Entering actionRemoveRelated(data=${data})`);
        const id = data.id;

        await this.confirm({
            message: this.translate('removeRecordConfirmation', 'messages'),
            confirmText: this.translate('Remove'),
        });

		logger.debug(`actionRemoveRelated(data=${data}): id → ${id}`);
        const model = this.collection.get(id);
		logger.debug(`actionRemoveRelated(data=${data}): model → ${model}`);

        if (!model) {
            return;
        }

        Ui.notifyWait();

        await model.destroy();

        Ui.success(this.translate('Removed'));

        this.collection.fetch().then(() => {});
		const _startApi_actionRemoveRelated_841 = Date.now();
		logger.debug(`actionRemoveRelated(data=${data}): API call took ${Date.now() - _startApi_actionRemoveRelated_841} ms`);

        this.model.trigger('after:unrelate');
        this.model.trigger(`after:unrelate:${this.link}`);
		logger.info(`<<< Exiting actionRemoveRelated(data=${data})`);
    }
}

export default ListRelatedView;
