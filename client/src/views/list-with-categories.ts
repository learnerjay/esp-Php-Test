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

import ListView from 'views/list';
import TreeCollection from 'collections/tree';
import type ListTreeRecordView from 'views/record/list-tree';
import type ListNestedCategoriesRecordView from 'views/record/list-nested-categories';
import Model from 'model';
import Ui from 'ui';
const logger = console;

class ListWithCategories extends ListView {

    protected template = 'list-with-categories'

    protected quickCreate: boolean = true

    readonly storeViewAfterCreate: boolean = true

    readonly storeViewAfterUpdate: boolean = true

    protected currentCategoryId: string | null = null

    protected currentCategoryName: string | null = null

    protected categoryScope: string

    protected categoryField = 'category'

    protected categoryFilterType = 'inCategory'

    protected isExpanded: boolean = false

    protected hasExpandedToggler: boolean = true

    protected expandedTogglerDisabled: boolean = false

    protected keepCurrentRootUrl: boolean = true

    protected hasNavigationPanel: boolean = false

    private nestedCollectionIsBeingFetched = false

    private nestedCategoriesCollection: TreeCollection

    protected isCategoryMultiple: boolean

    private defaultMaxSize: number

    private showEditLink: boolean

    protected categoriesDisabled: boolean

    private $nestedCategoriesContainer: JQuery
    private $listContainer: JQuery

    protected data() {
		logger.debug('>>> Entering data()');
        const data = {} as Record<string, any>;

        data.hasTree = (this.isExpanded || this.hasNavigationPanel) && !this.categoriesDisabled;
        data.hasNestedCategories = !this.categoriesDisabled;
		logger.debug(`data(): data.hasNestedCategories → ${data.hasNestedCategories}`);
        data.fallback = !data.hasTree && !data.hasNestedCategories;
		logger.debug(`data(): data.fallback → ${data.fallback}`);

		logger.debug('<<< Exiting data()');
        return data;
    }

    protected setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.addActionHandler('toggleExpandedFromNavigation', () => this.actionToggleExpandedFromNavigation());
        this.addActionHandler('manageCategories', () => this.actionManageCategories());

        this.defaultMaxSize = this.collection.maxSize;

		logger.debug(`setup(): this.defaultMaxSize → ${this.defaultMaxSize}`);
        if (!this.categoryScope) {
            this.categoryScope = `${this.scope}Category`;
        }

		logger.debug(`setup(): this.categoryScope → ${this.categoryScope}`);
        this.categoryField = this.getMetadata().get(`scopes.${this.categoryScope}.categoryField`) || this.categoryField;

        this.isCategoryMultiple = this.getMetadata()
            .get(`entityDefs.${this.scope}.fields.${this.categoryField}.type`) === 'linkMultiple';

        this.showEditLink = !!(
            this.getAcl().check(this.categoryScope, 'edit') ||
            this.getAcl().check(this.categoryScope, 'create')
        );

        const isExpandedByDefault = this.getMetadata()
            .get(['clientDefs', this.categoryScope, 'isExpandedByDefault']) || false;

		logger.debug(`setup(): isExpandedByDefault → ${isExpandedByDefault}`);
        if (isExpandedByDefault) {
            this.isExpanded = true;
        }

		logger.debug(`setup(): this.isExpanded → ${this.isExpanded}`);
        const isCollapsedByDefault = this.getMetadata()
            .get(['clientDefs', this.categoryScope, 'isCollapsedByDefault']) || false;

		logger.debug(`setup(): isCollapsedByDefault → ${isCollapsedByDefault}`);
        if (isCollapsedByDefault) {
            this.isExpanded = false;
        }

        this.categoriesDisabled =
            this.categoriesDisabled ||
            this.getMetadata().get(['scopes', this.categoryScope, 'disabled']) ||
            !this.getAcl().checkScope(this.categoryScope, 'read');

        if (this.categoriesDisabled) {
            this.isExpanded = true;
            this.hasExpandedToggler = false;
            this.hasNavigationPanel = false;
        } else if (!this.expandedTogglerDisabled) {
            if (!this.getUser().isPortal() && this.hasIsExpandedStoredValue()) {
				logger.debug(`setup(): this.hasExpandedToggler → ${this.hasExpandedToggler}`);
                this.isExpanded = this.getIsExpandedStoredValue();
            }

			logger.debug(`setup(): this.hasNavigationPanel → ${this.hasNavigationPanel}`);
            if (this.getUser().isPortal()) {
                this.hasExpandedToggler = false;
                this.isExpanded = false;
            }
        }

        if (this.hasNavigationPanelStoredValue()) {
            this.hasNavigationPanel = this.getNavigationPanelStoredValue();
        } else {
            this.hasNavigationPanel =
                this.getMetadata().get(`scopes.${this.categoryScope}.showNavigationPanel`) ||
                this.hasNavigationPanel;
        }

        const params = this.options.params || {};

        if ('categoryId' in params) {
            this.currentCategoryId = params.categoryId;
        }

		logger.debug(`setup(): this.currentCategoryId → ${this.currentCategoryId}`);
        this.applyCategoryToCollection();

        this.listenTo(this.collection, 'sync', (_c, _d, o) => {
            if (o && o.openCategory) {
                return;
            }

            this.controlListVisibility();
        });
		logger.debug('<<< Exiting setup()');
    }

    protected prepareCreateReturnDispatchParams(
        params: {
            controller?: string;
            action?: string| null;
            options?: Record<string, any> & {
                isReturn?: boolean;
                categoryId?: string,
                categoryName?: string | null,
            },
        }
    ) {
        if (this.currentCategoryId) {
            params.options ??= {};

            params.options.categoryId = this.currentCategoryId;
            params.options.categoryName = this.currentCategoryName;
        }
		logger.debug(`<<< Exiting prepareCreateReturnDispatchParams(params=${params})`);
    }

    setupReuse(params: Record<string, unknown>) {
		logger.debug(`>>> Entering setupReuse(params=${params})`);
        super.setupReuse(params);

        this.applyRoutingParams(params);
		logger.debug(`<<< Exiting setupReuse(params=${params})`);
    }

    private applyRoutingParams(params: Record<string, unknown>) {
		logger.debug(`>>> Entering applyRoutingParams(params=${params})`);
        if ('categoryId' in params) {
            if (params.categoryId !== this.currentCategoryId) {
                this.openCategory(params.categoryId as string | null, params.categoryName as string | null);
            }
        }

        this.selectCurrentCategory();
		logger.debug(`<<< Exiting applyRoutingParams(params=${params})`);
    }

    private hasTextFilter(): boolean {
		logger.debug('>>> Entering hasTextFilter()');
		logger.debug('<<< Exiting hasTextFilter()');
        return !!(
            this.collection.data.textFilter ||
            this.collection.where?.find(it => it.type === 'textFilter')
        );
    }

    private hasNavigationPanelStoredValue(): boolean {
		logger.debug('>>> Entering hasNavigationPanelStoredValue()');
		logger.debug('<<< Exiting hasNavigationPanelStoredValue()');
        return this.getStorage().has('state', `categories-navigation-panel-${this.scope}`);
    }

    private getNavigationPanelStoredValue(): boolean {
		logger.debug('>>> Entering getNavigationPanelStoredValue()');
        const value = this.getStorage().get('state', `categories-navigation-panel-${this.scope}`);
		logger.debug(`getNavigationPanelStoredValue(): value → ${value}`);

		logger.debug('<<< Exiting getNavigationPanelStoredValue()');
        return value === 'true' || value === true;
    }

    private setNavigationPanelStoredValue(value: boolean) {
		logger.debug(`>>> Entering setNavigationPanelStoredValue(value=${value})`);
		logger.debug(`<<< Exiting setNavigationPanelStoredValue(value=${value})`);
        return this.getStorage().set('state', `categories-navigation-panel-${this.scope}`, value);
    }

    private hasIsExpandedStoredValue(): boolean {
		logger.debug('>>> Entering hasIsExpandedStoredValue()');
		logger.debug('<<< Exiting hasIsExpandedStoredValue()');
        return this.getStorage().has('state', `categories-expanded-${this.scope}`);
    }

    private getIsExpandedStoredValue(): boolean {
		logger.debug('>>> Entering getIsExpandedStoredValue()');
        const value = this.getStorage().get('state', `categories-expanded-${this.scope}`);
		logger.debug(`getIsExpandedStoredValue(): value → ${value}`);

		logger.debug('<<< Exiting getIsExpandedStoredValue()');
        return value === 'true' || value === true ;
    }

    private setIsExpandedStoredValue(value: boolean) {
		logger.debug(`>>> Entering setIsExpandedStoredValue(value=${value})`);
		logger.debug(`<<< Exiting setIsExpandedStoredValue(value=${value})`);
        return this.getStorage().set('state', `categories-expanded-${this.scope}`, value);
    }

    protected afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$nestedCategoriesContainer = this.$el.find('.nested-categories-container');
        this.$listContainer = this.$el.find('.list-container');

        if (!this.hasView('list')) {
            if (!this.isExpanded) {
                this.hideListContainer();
            }

            this.loadList();
        } else {
            this.controlListVisibility();
        }

        if (
            !this.categoriesDisabled &&
            (this.isExpanded || this.hasNavigationPanel) &&
            !this.hasView('categories')
        ) {
            this.loadCategories();
        }

        if (!this.hasView('nestedCategories') && !this.categoriesDisabled) {
            this.loadNestedCategories();
        }

        this.$el.focus();
		logger.debug('<<< Exiting afterRender()');
    }

    private clearCategoryViews() {
		logger.debug('>>> Entering clearCategoryViews()');
        this.clearNestedCategoriesView();
        this.clearCategoriesView();
		logger.debug('<<< Exiting clearCategoryViews()');
    }

    private clearCategoriesView() {
		logger.debug('>>> Entering clearCategoriesView()');
        this.clearView('categories');
		logger.debug('<<< Exiting clearCategoriesView()');
    }

    private clearNestedCategoriesView() {
		logger.debug('>>> Entering clearNestedCategoriesView()');
        this.clearView('nestedCategories');
		logger.debug('<<< Exiting clearNestedCategoriesView()');
    }

    private emptyListContainer() {
		logger.debug('>>> Entering emptyListContainer()');
        this.$listContainer.empty();
		logger.debug('<<< Exiting emptyListContainer()');
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    private async actionExpand() {
		logger.debug('>>> Entering actionExpand()');
        this.isExpanded = true;
        this.setIsExpandedStoredValue(true);
        this.applyCategoryToCollection();
		logger.debug(`actionExpand(): this.isExpanded → ${this.isExpanded}`);
        this.clearNestedCategoriesView();

        if (this.getCategoriesView()) {
            this.getCategoriesView().isExpanded = true;
            this.getCategoriesView().expandToggleInactive = true;
        }

        this.reRender().then(() => {});

        this.emptyListContainer();

        await this.collection.fetch();
		const _start_actionExpand = Date.now();
		logger.info(`actionExpand(): API call took ${Date.now() - _start_actionExpand} ms`);

        if (this.getCategoriesView()) {
            this.getCategoriesView().expandToggleInactive = false;
            await this.getCategoriesView().reRender();
			logger.debug('<<< Exiting actionExpand()');
        }
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     */
    async actionCollapse() {
		logger.debug('>>> Entering actionCollapse()');
        this.isExpanded = false;
        this.setIsExpandedStoredValue(false);
        this.applyCategoryToCollection();
		logger.debug(`actionCollapse(): this.isExpanded → ${this.isExpanded}`);
        this.applyCategoryToNestedCategoriesCollection();
        this.clearNestedCategoriesView();

        if (this.getCategoriesView()) {
            this.getCategoriesView().isExpanded = false;
            this.getCategoriesView().expandToggleInactive = true;
        }

        this.reRender().then(() => {});

        this.emptyListContainer();

        await this.collection.fetch();
		const _start_actionCollapse = Date.now();
		logger.info(`actionCollapse(): API call took ${Date.now() - _start_actionCollapse} ms`);

        if (this.getCategoriesView()) {
            this.getCategoriesView().expandToggleInactive = false;
            await this.getCategoriesView().reRender();
			logger.debug('<<< Exiting actionCollapse()');
        }
    }

    // noinspection JSUnusedGlobalSymbols
    protected actionOpenCategory(data: {id?: string, name?: string}) {
		logger.debug(`>>> Entering actionOpenCategory(data=${data})`);
        this.openCategory(data.id || null, data.name);

        this.selectCurrentCategory();
        this.navigateToCurrentCategory();
		logger.debug(`<<< Exiting actionOpenCategory(data=${data})`);
    }

    private navigateToCurrentCategory() {
		logger.debug('>>> Entering navigateToCurrentCategory()');
        let url = `#${this.scope}`;

        if (this.currentCategoryId) {
            url += `/list/categoryId=${this.currentCategoryId}`;

            if (this._primaryFilter) {
                url += `&primaryFilter=${this.getHelper().escapeString(this._primaryFilter)}`;
            }
        } else {
            if (this._primaryFilter) {
                url += `/list/primaryFilter=${this.getHelper().escapeString(this._primaryFilter)}`;
            }
        }

        this.getRouter().navigate(url);
        this.updateLastUrl();
		logger.debug('<<< Exiting navigateToCurrentCategory()');
    }

    private selectCurrentCategory() {
		logger.debug('>>> Entering selectCurrentCategory()');
        const categoriesView = this.getCategoriesView();

		logger.debug(`selectCurrentCategory(): categoriesView → ${categoriesView}`);
        if (categoriesView) {
            categoriesView.setSelected(this.currentCategoryId);
            categoriesView.reRender();
			logger.debug('<<< Exiting selectCurrentCategory()');
        }
    }

    private openCategory(id: string | null, name: string | null = null) {
		logger.debug(`>>> Entering openCategory(id=${id},name=${name})`);
        this.getNestedCategoriesView().isLoading = true;
        this.getNestedCategoriesView().reRender();
		const _start_openCategory = Date.now();
        this.getNestedCategoriesView().isLoading = false;

        this.nestedCategoriesCollection.reset();
        this.collection.reset();
        this.collection.offset = 0;
        this.collection.maxSize = this.defaultMaxSize;

        this.emptyListContainer();

        this.currentCategoryId = id;
        this.currentCategoryName = name || id;
		logger.debug(`openCategory(id=${id},name=${name}): this.currentCategoryId → ${this.currentCategoryId}`);

        this.applyCategoryToNestedCategoriesCollection();
		logger.debug(`openCategory(id=${id},name=${name}): this.currentCategoryName → ${this.currentCategoryName}`);
        this.applyCategoryToCollection();

        this.collection.abortLastFetch();

        if (this.nestedCategoriesCollection) {
            this.nestedCategoriesCollection.abortLastFetch();

            this.hideListContainer();
            this.$nestedCategoriesContainer.addClass('hidden');

            Espo.Ui.notifyWait();

            const promises = [
                this.nestedCategoriesCollection.fetch().then(() => this.updateHeader()),
                this.collection.fetch({openCategory: true})
            ];

            Promise.all(promises)
                .then(() => {
                    Espo.Ui.notify(false);

                    this.controlNestedCategoriesVisibility();
                    this.controlListVisibility();
                });

			logger.info(`openCategory(id=${id}, name=${name}): API call took ${Date.now() - _start_openCategory} ms`);
            return;
        }

        this.collection.fetch()
            .then(() => {
                Espo.Ui.notify(false);
            });
			logger.debug(`<<< Exiting openCategory(id=${id},name=${name})`);
    }

    /**
     * @private
     */
    controlListVisibility() {
		logger.debug('>>> Entering controlListVisibility()');
        if (this.isExpanded) {
            this.showListContainer();

            return;
        }

        if (this.nestedCollectionIsBeingFetched) {
            return;
        }

        if (
            !this.collection.models.length &&
            this.nestedCategoriesCollection &&
            this.nestedCategoriesCollection.models.length &&
            !this.hasTextFilter()
        ) {
            this.hideListContainer();

            return;
        }

        this.showListContainer();
		logger.debug('<<< Exiting controlListVisibility()');
    }

    private controlNestedCategoriesVisibility() {
		logger.debug('>>> Entering controlNestedCategoriesVisibility()');
        this.$nestedCategoriesContainer.removeClass('hidden');
		logger.debug('<<< Exiting controlNestedCategoriesVisibility()');
    }

    private async getTreeCollection(): Promise<TreeCollection> {
        const collection = await this.getCollectionFactory().create(this.categoryScope);
		logger.debug(`getTreeCollection(): collection → ${collection}`);

        if (!(collection instanceof TreeCollection)) {
			logger.debug('>>> Entering getTreeCollection()');
			logger.debug('<<< Exiting getTreeCollection()');
            throw new Error(`Non-tree collection.`);
        }

        collection.url = `${collection.entityType}/action/listTree`;
        collection.setOrder(null, null);

        // @todo Revise. To remove?
        //this.collection.treeCollection = collection;

        await collection.fetch();
		const _startApi_getTreeCollection = Date.now();
		logger.info(`getTreeCollection(): API call took ${Date.now() - _startApi_getTreeCollection} ms`);

        return collection;
    }

    applyCategoryToNestedCategoriesCollection() {
		logger.debug('>>> Entering applyCategoryToNestedCategoriesCollection()');
        if (!this.nestedCategoriesCollection) {
            return;
        }

        this.nestedCategoriesCollection.parentId = this.currentCategoryId;
        this.nestedCategoriesCollection.currentCategoryId = this.currentCategoryId;
        this.nestedCategoriesCollection.currentCategoryName = this.currentCategoryName || this.currentCategoryId;
        this.nestedCategoriesCollection.where = [];
		logger.debug('<<< Exiting applyCategoryToNestedCategoriesCollection()');
    }

    private getNestedCategoriesCollection(callback: (collection: TreeCollection) => void)  {
        this.getCollectionFactory().create(this.categoryScope).then(async collection => {
            if (!(collection instanceof TreeCollection)) {
                throw new Error(`Non-tree collection.`);
            }

            this.nestedCategoriesCollection = collection;

			logger.debug(`getNestedCategoriesCollection(callback=${callback}): this.nestedCategoriesCollection → ${this.nestedCategoriesCollection}`);
            collection.setOrder(null, null);
            collection.url = `${collection.entityType}/action/listTree`;
			logger.debug(`getNestedCategoriesCollection(callback=${callback}): collection.url → ${collection.url}`);
            collection.data.checkIfEmpty = true;

            if (!this.getAcl().checkScope(this.scope, 'create')) {
                collection.data.onlyNotEmpty = true;
            }

            this.applyCategoryToNestedCategoriesCollection();

            this.nestedCollectionIsBeingFetched = true;

			logger.debug(`getNestedCategoriesCollection(callback=${callback}): this.nestedCollectionIsBeingFetched → ${this.nestedCollectionIsBeingFetched}`);
            // Needed even in expanded mode to display the header path.
            await collection.fetch();
			const _start_getNestedCategoriesCollection = Date.now();
			logger.info(`getNestedCategoriesCollection(callback=${callback}): API call took ${Date.now() - _start_getNestedCategoriesCollection} ms`);

            this.nestedCollectionIsBeingFetched = false;

            this.controlNestedCategoriesVisibility();
            this.controlListVisibility();

            this.updateHeader();

            callback.call(this, collection);
        });
    }

    protected getNestedCategoriesView() {
		logger.debug('>>> Entering getNestedCategoriesView()');
		logger.debug('<<< Exiting getNestedCategoriesView()');
        return this.getView('nestedCategories') as ListNestedCategoriesRecordView;
    }

    protected getCategoriesView(): ListTreeRecordView {
		logger.debug('>>> Entering getCategoriesView()');
		logger.debug('<<< Exiting getCategoriesView()');
        return this.getView('categories') as ListTreeRecordView;
    }

    private loadNestedCategories() {
		logger.debug('>>> Entering loadNestedCategories()');
        this.getNestedCategoriesCollection(collection => {
            this.createView('nestedCategories', 'views/record/list-nested-categories', {
                collection: collection,
                itemCollection: this.collection,
                selector: '.nested-categories-container',
                showEditLink: this.showEditLink,
                isExpanded: this.isExpanded,
                hasExpandedToggler: this.hasExpandedToggler,
                hasNavigationPanel: this.hasNavigationPanel,
                subjectEntityType: this.collection.entityType,
                primaryFilter: this._primaryFilter,
            }).then(view => {
                view.render();
            });
        });
    }
    private async loadCategories() {
		logger.debug('>>> Entering loadCategories()');
        const collection = await this.getTreeCollection();

        const view = await this.createView<ListTreeRecordView>('categories', 'views/record/list-tree', {
            collection: collection,
            selector: '.categories-container',
            selectable: true,
            showRoot: true,
            buttonsDisabled: true,
            checkboxes: false,
            showEditLink: this.showEditLink,
            isExpanded: this.isExpanded,
            hasExpandedToggler: this.hasExpandedToggler,
            readOnly: true,
        });

		logger.debug(`loadCategories(): collection → ${collection}`);
		logger.debug(`loadCategories(): view → ${view}`);
        if (this.currentCategoryId) {
            view.setSelected(this.currentCategoryId);
        }

        view.render().then(() => {});

        this.listenTo(view, 'select', (model: Model) => {
            if (!this.isExpanded) {
                let id = null;
				logger.debug(`loadCategories(): id → ${id}`);
                let name = null;
				logger.debug(`loadCategories(): name → ${name}`);

                if (model && model.id) {
                    id = model.id;
                    name = model.attributes.name;
                }

                this.openCategory(id, name);
                this.navigateToCurrentCategory();

                return;
            }

            this.currentCategoryId = null;
            this.currentCategoryName = '';
			logger.debug(`loadCategories(): this.currentCategoryId → ${this.currentCategoryId}`);

            if (model && model.id) {
				logger.debug(`loadCategories(): this.currentCategoryName → ${this.currentCategoryName}`);
                this.currentCategoryId = model.id;
                this.currentCategoryName = model.attributes.name;
            }

            this.collection.offset = 0;
            this.collection.maxSize = this.defaultMaxSize;
            this.collection.reset();

            this.applyCategoryToCollection();
            this.collection.abortLastFetch();

            this.openCategory(this.currentCategoryId, this.currentCategoryName);
            this.navigateToCurrentCategory();
        });
		logger.debug('<<< Exiting loadCategories()');
    }

    /**
     * @todo Move to helper. Together with select-records view.
     */
    private applyCategoryToCollection() {
		logger.debug('>>> Entering applyCategoryToCollection()');
        this.collection.whereFunction = () => {
            let filter: any;
            const isExpanded = this.isExpanded;

            if (!isExpanded && !this.hasTextFilter()) {
                if (this.isCategoryMultiple) {
                    if (this.currentCategoryId) {
                        filter = {
                            attribute: this.categoryField,
                            type: 'linkedWith',
                            value: [this.currentCategoryId]
                        };
                    } else {
                        filter = {
                            attribute: this.categoryField,
                            type: 'isNotLinked'
                        };
                    }
                } else {
                    if (this.currentCategoryId) {
                        filter = {
                            attribute: this.categoryField + 'Id',
                            type: 'equals',
                            value: this.currentCategoryId
                        };
                    } else {
                        filter = {
                            attribute: this.categoryField + 'Id',
                            type: 'isNull'
                        };
                    }
                }
            } else {
                if (this.currentCategoryId) {
                    filter = {
                        attribute: this.categoryField,
                        type: this.categoryFilterType,
                        value: this.currentCategoryId,
                    };
                }
            }

            if (filter) {
			logger.debug('<<< Exiting applyCategoryToCollection()');
                return [filter];
            }

            return [];
        };
    }

    getCreateAttributes(): Record<string, unknown> | null {
        let data: Record<string, unknown>;

        if (this.isCategoryMultiple) {
			logger.debug('>>> Entering getCreateAttributes()');
            if (this.currentCategoryId) {
                const names = {} as Record<string, any>;

                names[this.currentCategoryId] = this.getCurrentCategoryName();

                data = {};

                const idsAttribute = this.categoryField + 'Ids';
				logger.debug(`getCreateAttributes(): idsAttribute → ${idsAttribute}`);
                const namesAttribute = this.categoryField + 'Names';
				logger.debug(`getCreateAttributes(): namesAttribute → ${namesAttribute}`);

                data[idsAttribute] = [this.currentCategoryId];
                data[namesAttribute] = names;

                return data;
            }

			logger.debug('<<< Exiting getCreateAttributes()');
            return null;
        }

        const idAttribute = this.categoryField + 'Id';
		logger.debug(`getCreateAttributes(): idAttribute → ${idAttribute}`);
        const nameAttribute = this.categoryField + 'Name';
		logger.debug(`getCreateAttributes(): nameAttribute → ${nameAttribute}`);

        data = {};

        data[idAttribute] = this.currentCategoryId;
        data[nameAttribute] = this.getCurrentCategoryName();

        return data;
    }

    private getCurrentCategoryName(): string | null {
        if (this.currentCategoryName) {
			logger.debug('>>> Entering getCurrentCategoryName()');
			logger.debug('<<< Exiting getCurrentCategoryName()');
            return this.currentCategoryName;
        }

        if (
            this.nestedCategoriesCollection &&
            this.nestedCategoriesCollection.categoryData &&
            this.nestedCategoriesCollection.categoryData.name
        ) {
            return this.nestedCategoriesCollection.categoryData.name;
        }

        return this.currentCategoryId;
    }

    private actionManageCategories() {
		logger.debug('>>> Entering actionManageCategories()');
        this.clearCategoryViews();

        const url = `#${this.categoryScope}`;

        const options = {} as Record<string, any>;

        if (this.currentCategoryId) {
            options.currentId = this.currentCategoryId;
			logger.debug(`actionManageCategories(): options.currentId → ${options.currentId}`);
        }

        this.getRouter().navigate(url, {trigger: false});
        this.getRouter().dispatch(this.categoryScope, 'listTree', options);
		logger.debug('<<< Exiting actionManageCategories()');
    }

    getHeader(): string {
        if (!this.nestedCategoriesCollection) {
			logger.debug('>>> Entering getHeader()');
			logger.debug('<<< Exiting getHeader()');
            return super.getHeader();
        }

        const path = this.nestedCategoriesCollection.path;

        if (!path || path.length === 0) {
            return super.getHeader();
        }

        let rootUrl = `#${this.scope}`;

        if (this._primaryFilter) {
            const filterPart = this.getHelper().escapeString(this._primaryFilter);

            rootUrl += `/list/primaryFilter=${filterPart}`;
        }

        const root = document.createElement('span');
		logger.warn(`getHeader(): root → ${root}`);
        root.style.userSelect = 'none';

        const a = document.createElement('a');
		logger.debug(`getHeader(): a → ${a}`);
        a.href = rootUrl;
        a.textContent = this.translate(this.scope, 'scopeNamesPlural');
		logger.debug(`getHeader(): a.href → ${a.href}`);
        a.dataset.action = 'openCategory';
        a.classList.add('action');
        a.style.userSelect = 'none';

        root.append(a);

        const iconHtml = this.getHeaderIconHtml();
		logger.debug(`getHeader(): iconHtml → ${iconHtml}`);

        if (iconHtml) {
            root.insertAdjacentHTML('afterbegin', iconHtml);
        }

        const list = [root] as any[];

        const currentName = this.nestedCategoriesCollection.categoryData?.name;
        const upperId = this.nestedCategoriesCollection.categoryData?.upperId;
        const upperName = this.nestedCategoriesCollection.categoryData?.upperName;

        if (path.length > 2) {
            list.push('...');
        }

        if (upperId) {
            const upperIdPart = this.getHelper().escapeString(upperId);
			logger.debug(`getHeader(): upperIdPart → ${upperIdPart}`);

            let url = `${rootUrl}/list/categoryId=${upperIdPart}`;

            if (this._primaryFilter) {
                const filterPart = this.getHelper().escapeString(this._primaryFilter);
				logger.debug(`getHeader(): filterPart → ${filterPart}`);

                url += `&primaryFilter=${filterPart}`;
            }

            const folder = document.createElement('a');
			logger.debug(`getHeader(): folder → ${folder}`);
            folder.href = url;
            folder.textContent = upperName ?? null;
			logger.debug(`getHeader(): folder.href → ${folder.href}`);
			logger.debug(`getHeader(): folder.textContent → ${folder.textContent}`);
            folder.classList.add('action');
            folder.dataset.action = 'openCategory';
            folder.dataset.id = upperId;
            folder.dataset.name = upperName;
            folder.style.userSelect = 'none';

            list.push(folder);
        }

        const last = document.createElement('span');
		logger.debug(`getHeader(): last → ${last}`);
        last.textContent = currentName ?? null;
        last.dataset.action = 'fullRefresh';
		logger.debug(`getHeader(): last.textContent → ${last.textContent}`);
        last.style.cursor = 'pointer';
        last.style.userSelect = 'none';

        list.push(last);

        return this.buildHeaderHtml(list);
    }

    protected updateHeader() {
		logger.debug('>>> Entering updateHeader()');
        this.getHeaderView()?.reRender();
		logger.debug('<<< Exiting updateHeader()');
    }

    protected hideListContainer() {
		logger.debug('>>> Entering hideListContainer()');
        this.$listContainer.addClass('hidden');
		logger.debug('<<< Exiting hideListContainer()');
    }

    protected showListContainer() {
		logger.debug('>>> Entering showListContainer()');
        this.$listContainer.removeClass('hidden');
		logger.debug('<<< Exiting showListContainer()');
    }

    // noinspection JSUnusedGlobalSymbols
    protected async actionToggleNavigationPanel(): Promise<void> {
		logger.debug('>>> Entering actionToggleNavigationPanel()');
        this.hasNavigationPanel = !this.hasNavigationPanel;

        this.setNavigationPanelStoredValue(this.hasNavigationPanel);
		logger.debug(`actionToggleNavigationPanel(): this.hasNavigationPanel → ${this.hasNavigationPanel}`);

        await this.reRender();

        this.loadNestedCategories();
		logger.debug('<<< Exiting actionToggleNavigationPanel()');
    }

    prepareRecordViewOptions(options: Record<string, any>) {
		logger.debug(`>>> Entering prepareRecordViewOptions(options=${options})`);
        super.prepareRecordViewOptions(options);

        options.forceDisplayTopBar = false;
		logger.debug(`prepareRecordViewOptions(options=${options}): options.forceDisplayTopBar → ${options.forceDisplayTopBar}`);
    }

    private async actionToggleExpandedFromNavigation() {
		logger.debug('>>> Entering actionToggleExpandedFromNavigation()');
        this.isExpanded = !this.isExpanded;

        this.hasNavigationPanel = true;
		logger.debug(`actionToggleExpandedFromNavigation(): this.isExpanded → ${this.isExpanded}`);
        this.setNavigationPanelStoredValue(this.hasNavigationPanel);

		logger.debug(`actionToggleExpandedFromNavigation(): this.hasNavigationPanel → ${this.hasNavigationPanel}`);
        const a = this.element.querySelector<HTMLAnchorElement>('a[data-role="expandButtonContainer"]');
		logger.debug(`actionToggleExpandedFromNavigation(): a → ${a}`);

        if (a) {
            a.classList.add('disabled');
        }

        Ui.notifyWait();

        if (this.isExpanded) {
            await this.actionExpand();
        } else {
            await this.actionCollapse();
        }

        Ui.notify();
		logger.debug('<<< Exiting actionToggleExpandedFromNavigation()');
    }

    protected async actionFullRefresh() {
		logger.debug('>>> Entering actionFullRefresh()');
        await Promise.all([
            super.actionFullRefresh(),
            this.nestedCategoriesCollection?.fetch(),
        ]);
		logger.debug('<<< Exiting actionFullRefresh()');
    }
}

export default ListWithCategories;
