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

/** @module views/record/panels/relationship */

import BottomPanelView from 'views/record/panels/bottom';
import SearchManager from 'search-manager';
import RecordModal from 'helpers/record-modal';
import CreateRelatedHelper from 'helpers/record/create-related';
import SelectRelatedHelper from 'helpers/record/select-related';
import {inject} from 'di';
import WebSocketManager from 'web-socket-manager';
const logger = console;

/**
 * A relationship panel.
 *
 * @property {Object} defs
 */
class RelationshipPanelView extends BottomPanelView {

    /** @inheritDoc */
    template = 'record/panels/relationship'

    /**
     * A row-actions view.
     *
     * @protected
     */
    rowActionsView = 'views/record/row-actions/relationship'

    /**
     * An API URL.
     *
     * @protected
     * @type {string|null}
     */
    url = null

    /**
     * @type {string}
     * @deprecated Use `entityType`.
     */
    scope

    /**
     * An entity type.
     * @type {string}
     */
    entityType

    /**
     * Read-only.
     */
    readOnly = false

    /**
     * Fetch a collection on a model 'after:relate' event.
     *
     * @protected
     */
    fetchOnModelAfterRelate = false

    /**
     * @protected
     */
    noCreateScopeList = ['User', 'Team', 'Role', 'Portal']

    /**
     * Records per page. If not set, the value from config is used.
     *
     * @protected
     * @type {number|null}
     */
    recordsPerPage = null

    /**
     * @protected
     */
    viewModalView = null

    /**
     * @protected
     */
    listLayoutName

    /**
     * Also used by the stream panel view.
     *
     * @protected
     * @type {WebSocketManager}
     * @since 9.2.0
     */
    @inject(WebSocketManager)
    webSocketManager

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.link = this.link || this.defs.link || this.panelName;

		logger.debug(`setup(): this.link → ${this.link}`);
        if (!this.link) {
            throw new Error(`No link or panelName.`);
        }

        // noinspection JSDeprecatedSymbols
        if (!this.scope && !this.entityType) {
            if (!this.model) {
                throw new Error(`No model passed.`);
            }

            if (!(this.link in this.model.defs.links)) {
                throw new Error(`Link '${this.link}' is not defined in model '${this.model.entityType}'.`);
            }
        }

        // noinspection JSDeprecatedSymbols
        if (this.scope && !this.entityType) {
            // For backward compatibility.
            // noinspection JSDeprecatedSymbols
            this.entityType = this.scope;
        }

        this.entityType = this.entityType || this.model.defs.links[this.link].entity;
		logger.debug(`setup(): this.entityType → ${this.entityType}`);

        // For backward compatibility.
        // noinspection JSDeprecatedSymbols
        this.scope = this.entityType;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        /** @type {Record} */
        const linkDefs = this.getMetadata().get(`entityDefs.${this.model.entityType}.links.${this.link}`) || {};
		logger.debug(`setup(): linkDefs → ${linkDefs}`);

        const url = this.url = this.url || `${this.model.entityType}/${this.model.id}/${this.link}`;
		logger.info(`setup(): url → ${url}`);

        if (!('create' in this.defs)) {
            this.defs.create = true;
        }

        if (!('select' in this.defs)) {
            this.defs.select = true;
        }

        if (!('view' in this.defs)) {
            this.defs.view = true;
        }

        if (linkDefs.readOnly) {
            let hasCreate = false;

            if (this.entityType && linkDefs.foreign) {
                const foreign = linkDefs.foreign;

                /** @type {Record} */
                const foreignLinkDefs =
                    this.getMetadata().get(`entityDefs.${this.entityType}.links.${foreign}`) || {};

                if (foreignLinkDefs.type === 'belongsTo') {
                    hasCreate = true;
                } else if (
                    foreignLinkDefs.type === 'hasMany' &&
                    this.getMetadata().get(`entityDefs.${this.entityType}.fields.${foreign}.type`) === 'linkMultiple'
                ) {
                    hasCreate = true;
                }
            }

            if (!hasCreate) {
                this.defs.create = false;
            }

            this.defs.select = false;
        }

        this.filterList = this.defs.filterList || this.filterList || null;

		logger.debug(`setup(): this.filterList → ${this.filterList}`);
        if (this.filterList && this.filterList.length) {
            this.filter = this.getStoredFilter() || this.filterList[0];

            if (this.filter === 'all') {
                this.filter = null;
            }
        }

		logger.debug(`setup(): this.filter → ${this.filter}`);
        this.setupCreateAvailability();

        this.setupTitle();

        if (this.defs.createDisabled) {
            this.defs.create = false;
        }

        if (this.defs.selectDisabled) {
            this.defs.select = false;
        }

        if (this.defs.viewDisabled) {
            this.defs.view = false;
        }

        const unlinkDisabled = this.defs.unlinkDisabled || this.model.getLinkParam(this.link, 'readOnly');
		logger.debug(`setup(): unlinkDisabled → ${unlinkDisabled}`);

        let hasCreate = false;

        if (this.defs.create) {
            if (
                this.getAcl().check(this.entityType, 'create') &&
                !~this.noCreateScopeList.indexOf(this.entityType)
            ) {
                this.buttonList.push({
                    title: 'Create',
                    action: this.defs.createAction || 'createRelated',
                    link: this.link,
                    html: '<span class="fas fa-plus"></span>',
                    data: {
                        link: this.link,
                    },
                    acl: this.defs.createRequiredAccess || null,
                });

                hasCreate = true;
            }
        }

        if (this.defs.select) {
            const data = {link: this.link};
			logger.debug(`setup(): data → ${data}`);

            if (this.defs.selectPrimaryFilterName) {
                data.primaryFilterName = this.defs.selectPrimaryFilterName;
				logger.debug(`setup(): data.primaryFilterName → ${data.primaryFilterName}`);
            }

            if (this.defs.selectBoolFilterList) {
                data.boolFilterList = this.defs.selectBoolFilterList;
				logger.debug(`setup(): data.boolFilterList → ${data.boolFilterList}`);
            }

            data.massSelect = this.defs.massSelect;
			logger.debug(`setup(): data.massSelect → ${data.massSelect}`);
            data.createButton = hasCreate;

            this.actionList.unshift({
                label: 'Select',
                action: this.defs.selectAction || 'selectRelated',
                data: data,
                acl: this.defs.selectRequiredAccess || 'edit',
                iconClass: 'fas fa-angle-up',
            });
        }

        if (this.defs.view) {
            this.actionList.unshift({
                label: 'View List',
                action: this.defs.viewAction || 'viewRelatedList',
                iconClass: 'fas fa-align-justify',
            });
        }

        this.setupActions();

        let layoutName = 'listSmall';
		logger.debug(`setup(): layoutName → ${layoutName}`);

        this.setupListLayout();

        if (this.listLayoutName) {
            layoutName = this.listLayoutName;
        }

        let listLayout = null;
		logger.debug(`setup(): listLayout → ${listLayout}`);

        const layout = this.defs.layout || null;

        if (layout) {
            if (typeof layout === 'string') {
                layoutName = layout;
            } else {
                layoutName = 'listRelationshipCustom';
                listLayout = layout;
            }
        }

        this.listLayout = listLayout;
        this.layoutName = layoutName;
		logger.debug(`setup(): this.listLayout → ${this.listLayout}`);

        this.setupSorting();
		logger.debug(`setup(): this.layoutName → ${this.layoutName}`);

        this.wait(true);

        this.getCollectionFactory().create(this.entityType, collection => {
            collection.maxSize = this.recordsPerPage || this.getConfig().get('recordsPerPageSmall') || 5;

            if (this.defs.filters) {
                const searchManager = new SearchManager(collection);
				logger.debug(`setup(): searchManager → ${searchManager}`);

                searchManager.setAdvanced(this.defs.filters);

                collection.where = searchManager.getWhere();
            }

            if (this.defs.primaryFilter) {
                this.filter = this.defs.primaryFilter;
            }

            collection.url = collection.urlRoot = url;
			logger.debug(`setup(): collection.url → ${collection.url}`);

            if (this.defaultOrderBy) {
                collection.setOrder(this.defaultOrderBy, this.defaultOrder || false, true);
            }

            this.collection = collection;

			logger.debug(`setup(): this.collection → ${this.collection}`);
            collection.parentModel = this.model;
			logger.debug(`setup(): collection.parentModel → ${collection.parentModel}`);

            this.setFilter(this.filter);

            if (this.fetchOnModelAfterRelate) {
                this.listenTo(this.model, 'after:relate', () => collection.fetch());
				const _start_setup = Date.now();
            }

			logger.info(`setup(): API call took ${Date.now() - _start_setup} ms`);
            this.listenTo(this.model, `update-related:${this.link} update-all`, () => collection.fetch());

            this.listenTo(this.collection, 'change', () => {
                this.model.trigger(`after:related-change:${this.link}`);
            });

            if (this.defs.syncWithModel) {
                this.listenTo(this.model, 'sync', (m, a, o) => {
                    if (!o.patch && !o.highlight) {
                        // Skip if not save and not web-socket update.
                        return;
                    }

                    if (
                        this.collection.lastSyncPromise &&
                        this.collection.lastSyncPromise.getReadyState() < 4
                    ) {
                        return;
                    }

                    this.collection.fetch();
                });
            }

            const viewName =
                this.defs.recordListView ||
                this.getMetadata().get(['clientDefs', this.entityType, 'recordViews', 'listRelated']) ||
                this.getMetadata().get(['clientDefs', this.entityType, 'recordViews', 'list']) ||
                'views/record/list';

            this.listViewName = viewName;
            this.rowActionsView = this.defs.readOnly ? false : (this.defs.rowActionsView || this.rowActionsView);
			logger.debug(`setup(): this.listViewName → ${this.listViewName}`);

            this.once('after:render', async () => {
                const view = /** @type {import('views/record/list').default} */
                    await this.createView('list', viewName, {
                        collection: collection,
                        layoutName: layoutName,
                        listLayout: listLayout,
                        checkboxes: false,
                        rowActionsView: this.rowActionsView,
                        buttonsDisabled: true,
                        selector: '.list-container',
                        skipBuildRows: true,
                        rowActionsOptions: {
                            unlinkDisabled: unlinkDisabled,
                            editDisabled: this.defs.editDisabled,
                            removeDisabled: this.defs.removeDisabled,
                        },
                        displayTotalCount: false,
                        additionalRowActionList: this.defs.rowActionList,
                    });

                let selectAttributeList = await view.getSelectAttributeList();

                if (selectAttributeList) {
                    if (this.defs.mandatoryAttributeList) {
                        selectAttributeList = [...selectAttributeList, ...this.defs.mandatoryAttributeList];

                        selectAttributeList = selectAttributeList
                            .filter((it, i) => selectAttributeList.indexOf(it) === i);
                    }

                    collection.data.select = selectAttributeList.join(',');
                }

                if (!this.defs.hidden) {
                    collection.fetch();

                    return;
                }

                this.once('show', () => collection.fetch());

                if (this.defs.syncBackWithModel) {
                    this.listenTo(view, 'after:save after:delete', () => this.processSyncBack());
                }
            });

            this.wait(false);
        });

        this.setupFilterActions();
        this.setupLast();
		logger.debug('<<< Exiting setup()');
    }

    /**
     * Set up lastly.
     *
     * @protected
     */
    setupLast() {}

    /**
     * Set up title.
     *
     * @protected
     */
    setupTitle() {
		logger.debug('>>> Entering setupTitle()');
        this.title = this.title || this.translate(this.link, 'links', this.model.entityType);

        let iconHtml = '';
		logger.debug(`setupTitle(): iconHtml → ${iconHtml}`);

        if (!this.getConfig().get('scopeColorsDisabled')) {
            iconHtml = this.getHelper().getScopeColorIconHtml(this.entityType);
        }

        let titlePart;

        if (this.defs.label) {
            titlePart = this.translate(this.defs.label, 'labels', this.entityType);

            const parentEntityType = this.model?.entityType;

            if (parentEntityType && this.getLanguage().has(this.defs.label, 'labels', parentEntityType)) {
                titlePart = this.translate(this.defs.label, 'labels', parentEntityType);
            }
        } else {
            titlePart = this.title;
        }

		logger.debug(`setupTitle(): titlePart → ${titlePart}`);
        this.titleHtml = iconHtml + this.getHelper().escapeString(titlePart);

        if (this.filter && this.filter !== 'all') {
            const filterPart = this.getHelper().escapeString(this.translateFilter(this.filter));
			logger.debug(`setupTitle(): filterPart → ${filterPart}`);

            this.titleHtml += ' &middot; ' + filterPart;
			logger.debug('<<< Exiting setupTitle()');
        }
    }

    /**
     * Set up sorting.
     *
     * @protected
     */
    setupSorting() {
		logger.debug('>>> Entering setupSorting()');
        let orderBy = this.defs.orderBy || this.defs.sortBy || this.orderBy;
        let order = this.defs.orderDirection || this.orderDirection || this.order;
		logger.debug(`setupSorting(): orderBy → ${orderBy}`);
		logger.debug(`setupSorting(): order → ${order}`);

        if ('asc' in this.defs) { // @todo Remove.
            order = this.defs.asc ? 'asc' : 'desc';
        }

        if (!orderBy) {
            orderBy = this.getMetadata().get(['entityDefs', this.entityType, 'collection', 'orderBy']);
            order = this.getMetadata().get(['entityDefs', this.entityType, 'collection', 'order'])
        }

        if (orderBy && !order) {
            order = 'asc';
        }

        this.defaultOrderBy = orderBy;
        this.defaultOrder = order;
    }

    /**
     * Set up a list layout.
     *
     * @protected
     */
    setupListLayout() {}

    /**
     * Set up actions.
     *
     * @protected
     */
    setupActions() {}

    /**
     * Set up filter actions.
     *
     * @protected
     */
    setupFilterActions() {
		logger.debug('>>> Entering setupFilterActions()');
        if (!(this.filterList && this.filterList.length)) {
            return;
        }

        this.actionList.push(false);

        this.filterList.slice(0).forEach((item) => {
            let selected;

            selected = item === 'all' ?
                !this.filter :
                item === this.filter;

            const label = this.translateFilter(item);
			logger.debug(`setupFilterActions(): label → ${label}`);

            const $item =
                $('<div>')
                    .append(
                        $('<span>')
                            .addClass('check-icon fas fa-check pull-right')
                            .addClass(!selected ? 'hidden' : '')
                    )
                    .append(
                        $('<div class="item-text">').text(label)
                    );

            this.actionList.push({
                action: 'selectFilter',
                html: $item.get(0).innerHTML,
                data: {
                    name: item,
                },
            });
        });
		logger.debug('<<< Exiting setupFilterActions()');
    }

    /**
     * Translate a filter.
     *
     * @param {string} name A name.
     * @return {string}
     */
    translateFilter(name) {
		logger.debug(`>>> Entering translateFilter(name=${name})`);
		logger.debug(`<<< Exiting translateFilter(name=${name})`);
        return this.translate(name, 'presetFilters', this.entityType);
    }

    /**
     * @protected
     */
    getStoredFilter() {
		logger.debug('>>> Entering getStoredFilter()');
        const key = 'panelFilter' + this.model.entityType + '-' + (this.panelName || this.link);

		logger.warn(`getStoredFilter(): key → ${key}`);
		logger.debug('<<< Exiting getStoredFilter()');
        return this.getStorage().get('state', key) || null;
    }

    /**
     * @private
     */
    storeFilter(filter) {
		logger.debug(`>>> Entering storeFilter(filter=${filter})`);
        const key = 'panelFilter' + this.model.entityType + '-' + (this.panelName || this.link);

		logger.warn(`storeFilter(filter=${filter}): key → ${key}`);
        if (filter) {
            this.getStorage().set('state', key, filter);
        } else {
            this.getStorage().clear('state', key);
			logger.debug(`<<< Exiting storeFilter(filter=${filter})`);
        }
    }

    /**
     * Set a filter.
     *
     * @param {string} filter A filter.
     */
    setFilter(filter) {
		logger.debug(`>>> Entering setFilter(filter=${filter})`);
        this.filter = filter;
        this.collection.data.primaryFilter = null;
		logger.debug(`setFilter(filter=${filter}): filter → ${filter}`);
		logger.debug(`setFilter(filter=${filter}): this.filter → ${this.filter}`);

        if (filter && filter !== 'all') {
            this.collection.data.primaryFilter = filter;
			logger.debug(`<<< Exiting setFilter(filter=${filter})`);
        }
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * A `select-filter` action.
     *
     * @protected
     */
    actionSelectFilter(data) {
		logger.debug(`>>> Entering actionSelectFilter(data=${data})`);
        const filter = data.name;
        let filterInternal = filter;

        if (filter === 'all') {
            filterInternal = false;
        }

        this.storeFilter(filterInternal);
        this.setFilter(filterInternal);

        this.filterList.forEach(item => {
            const $el = this.$el.closest('.panel').find('[data-name="' + item + '"] span');

            if (item === filter) {
                $el.removeClass('hidden');
            } else {
                $el.addClass('hidden');
            }
        });

        this.collection.abortLastFetch();
        this.collection.reset();

        const listView = this.getView('list');
		logger.debug(`actionSelectFilter(data=${data}): listView → ${listView}`);

        if (listView && listView.$el) {
            const height = listView.$el.parent().get(0).clientHeight;
			logger.debug(`actionSelectFilter(data=${data}): height → ${height}`);

            listView.$el.empty();

            if (height) {
                listView.$el.parent().css('height', height + 'px');
            }
        }

        this.collection.fetch().then(() => {
            listView.$el.parent().css('height', '');
        });

		const _startApi_actionSelectFilter = Date.now();
		logger.info(`actionSelectFilter(data=${data}): API call took ${Date.now() - _startApi_actionSelectFilter} ms`);
        this.setupTitle();

        if (this.isRendered()) {
			logger.debug(`<<< Exiting actionSelectFilter(data=${data})`);
            this.$el.closest('.panel')
                .find('> .panel-heading > .panel-title > span')
                .html(this.titleHtml);
        }
    }

    /**
     * A `refresh` action.
     *
     * @protected
     */
    async actionRefresh() {
		logger.debug('>>> Entering actionRefresh()');
        Espo.Ui.notifyWait();

		const _start_actionRefresh = Date.now();
        await this.collection.fetch()

		logger.info(`actionRefresh(): API call took ${Date.now() - _start_actionRefresh} ms`);
        Espo.Ui.notify();
		logger.debug('<<< Exiting actionRefresh()');
    }

    /**
     * A `view-related-list` action.
     *
     * @protected
     * @param {{
     *     scope?: string,
     *     entityType: string,
     *     title?: string,
     *     url?: string,
     *     viewOptions?: Record,
     * }} data
     */
    actionViewRelatedList(data) {
		logger.debug(`>>> Entering actionViewRelatedList(data=${data})`);
        const entityType = data.scope || data.entityType || this.entityType;

        const viewName =
            this.getMetadata()
                .get(`clientDefs.${this.model.entityType}.relationshipPanels.${this.link}.viewModalView`) ||
            this.getMetadata().get(`clientDefs.${entityType}.modalViews.relatedList`) ||
            this.viewModalView ||
            'views/modals/related-list';

        let filter = this.filter;

        if (this.relatedListFiltersDisabled) {
            filter = null;
        }

        const options = {
            model: this.model,
            panelName: this.panelName,
            link: this.link,
            entityType: entityType,
            defs: this.defs,
            title: data.title || this.title,
            filterList: this.filterList,
            filter: filter,
            layoutName: this.layoutName,
            defaultOrder: this.defaultOrder,
            defaultOrderBy: this.defaultOrderBy,
            url: data.url || this.url,
            listViewName: this.listViewName,
            createDisabled: !this.isCreateAvailable(entityType),
            selectDisabled: !this.isSelectAvailable(entityType),
            rowActionsView: this.rowActionsView,
            panelCollection: this.collection,
            filtersDisabled: this.relatedListFiltersDisabled,
        };

        if (data.viewOptions) {
            for (const item in data.viewOptions) {
                options[item] = data.viewOptions[item];
            }
        }

        Espo.Ui.notifyWait();

        this.createView('modalRelatedList', viewName, options, view => {
            Espo.Ui.notify(false);

            view.render();

            this.listenTo(view, 'action', (event, element) => {
                Espo.Utils.handleAction(this, event, element);
            });

            this.listenToOnce(view, 'close', () => {
                this.clearView('modalRelatedList');
            });
        });
    }

    /**
     * Is create available.
     *
     * @protected
     * @param {string} scope A scope (entity type).
     * @return {boolean};
     */
    isCreateAvailable(scope) {
		logger.debug(`>>> Entering isCreateAvailable(scope=${scope})`);
		logger.debug(`<<< Exiting isCreateAvailable(scope=${scope})`);
        return !!this.defs.create;
    }

    // noinspection JSUnusedLocalSymbols
    /**
     * Is select available.
     *
     * @protected
     * @param {string} scope A scope (entity type).
     * @return {boolean};
     */
    isSelectAvailable(scope) {
		logger.debug(`>>> Entering isSelectAvailable(scope=${scope})`);
		logger.debug(`<<< Exiting isSelectAvailable(scope=${scope})`);
        return !!this.defs.select;
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * A `view-related` action.
     *
     * @protected
     */
    actionViewRelated(data) {
		logger.debug(`>>> Entering actionViewRelated(data=${data})`);
        const id = data.id;
        const model = this.collection.get(id);
		logger.debug(`actionViewRelated(data=${data}): id → ${id}`);
		logger.debug(`actionViewRelated(data=${data}): model → ${model}`);

        if (!model) {
            return;
        }

        const scope = model.entityType;

        const helper = new RecordModal();
		logger.debug(`actionViewRelated(data=${data}): helper → ${helper}`);

        helper
            .showDetail(this, {
                entityType: scope,
                id: id,
                model: model,
                afterSave: model => {
                    if (!model) {
                        return;
                    }

                    this.collection.fetch();

                    this.processSyncBack();
                },
            });
			logger.info(`actionViewRelated(data=${data}): API call took ${Date.now() - _start_actionViewRelated} ms`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * An `edit-related` action.
     *
     * @protected
     */
    actionEditRelated(data) {
		logger.debug(`>>> Entering actionEditRelated(data=${data})`);
        const id = data.id;
        const entityType = this.collection.get(id).entityType;
		logger.debug(`actionEditRelated(data=${data}): id → ${id}`);
		logger.debug(`actionEditRelated(data=${data}): entityType → ${entityType}`);

        const helper = new RecordModal();

        helper.showEdit(this, {
            entityType: entityType,
            id: id,
            afterSave: () => {
                this.collection.fetch();
				const _start_actionEditRelated = Date.now();
				logger.info(`actionEditRelated(data=${data}): API call took ${Date.now() - _start_actionEditRelated} ms`);

                this.processSyncBack();
				logger.debug(`<<< Exiting actionEditRelated(data=${data})`);
            },
        });
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * An `unlink-related` action.
     *
     * @protected
     */
    actionUnlinkRelated(data) {
		logger.debug(`>>> Entering actionUnlinkRelated(data=${data})`);
        const id = data.id;

        this.confirm({
            message: this.translate('unlinkRecordConfirmation', 'messages'),
            confirmText: this.translate('Unlink'),
        }, () => {
            Espo.Ui.notifyWait();
			logger.debug(`actionUnlinkRelated(data=${data}): id → ${id}`);

            Espo.Ajax
                .deleteRequest(this.collection.url, {id: id})
                .then(() => {
                    Espo.Ui.success(this.translate('Unlinked'));

                    this.collection.fetch();
					const _start_actionUnlinkRelated = Date.now();
					logger.info(`actionUnlinkRelated(data=${data}): API call took ${Date.now() - _start_actionUnlinkRelated} ms`);

                    this.model.trigger('after:unrelate');
                    this.model.trigger('after:unrelate:' + this.link);

                    this.processSyncBack();
                });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * A `remove-related` action.
     *
     * @protected
     * @param {{id?: string}} [data]
     * @return {Promise<void>}
     */
    async actionRemoveRelated(data) {
		logger.debug(`>>> Entering actionRemoveRelated(data=${data})`);
        const id = data.id;

		logger.debug(`actionRemoveRelated(data=${data}): id → ${id}`);
        const model = this.collection.get(id);
		logger.debug(`actionRemoveRelated(data=${data}): model → ${model}`);
        const index = this.collection.indexOf(model);

        if (!model) {
            throw new Error("No model.");
        }

        await this.confirm({
            message: this.translate('removeRecordConfirmation', 'messages'),
            confirmText: this.translate('Remove'),
        });

        Espo.Ui.notifyWait();

        try {
            await model.destroy({wait: true});
        } catch (e) {
			logger.error(`Exception in actionRemoveRelated(data=${data}): ${e.message}`, e);
            if (!this.collection.models.includes(model)) {
                this.collection.add(model, {at: index});
            }

            return;
        }


        Espo.Ui.success(this.translate('Removed'));

        this.collection.fetch().then(() => {});
		const _startApi_actionRemoveRelated = Date.now();
		logger.info(`actionRemoveRelated(data=${data}): API call took ${Date.now() - _startApi_actionRemoveRelated} ms`);

        this.model.trigger('after:unrelate');
        this.model.trigger(`after:unrelate:${this.link}`);

        this.processSyncBack();
		logger.debug(`<<< Exiting actionRemoveRelated(data=${data})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * An `unlink-all-related` action.
     *
     * @protected
     */
    actionUnlinkAllRelated(data) {
		logger.debug(`>>> Entering actionUnlinkAllRelated(data=${data})`);
        this.confirm(this.translate('unlinkAllConfirmation', 'messages'), () => {
            Espo.Ui.notifyWait();

            Espo.Ajax
                .postRequest(this.model.entityType + '/action/unlinkAll', {
                    link: data.link,
                    id: this.model.id,
                })
                .then(() => {
                    Espo.Ui.success(this.translate('Unlinked'));

                    this.collection.fetch();
					const _start_actionUnlinkAllRelated = Date.now();
					logger.info(`actionUnlinkAllRelated(data=${data}): API call took ${Date.now() - _start_actionUnlinkAllRelated} ms`);

                    this.model.trigger('after:unrelate');
                    this.model.trigger('after:unrelate:' + this.link);

                    this.processSyncBack();
                });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @protected
     * @since 8.4.0
     */
    actionCreateRelated() {
		logger.debug('>>> Entering actionCreateRelated()');
        const helper = new CreateRelatedHelper(this);

        helper.process(this.model, this.link, {
            afterSave: () => {
                this.processSyncBack();
				logger.debug('<<< Exiting actionCreateRelated()');
            },
        });
    }

    /**
     * @protected
     */
    processSyncBack() {
		logger.debug('>>> Entering processSyncBack()');
        if (!this.defs.syncBackWithModel || this.webSocketManager.isEnabled()) {
            return;
        }

		const _start_processSyncBack = Date.now();
		logger.info(`processSyncBack(): API call took ${Date.now() - _start_processSyncBack} ms`);
        this.model.fetch({highlight: true});
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @protected
     * @since 8.4.0
     */
    actionSelectRelated() {
		logger.debug('>>> Entering actionSelectRelated()');
        const helper = new SelectRelatedHelper(this);

        helper.process(this.model, this.link, {
            hasCreate: this.defs.create,
            onCreate: () => this.actionCreateRelated(),
        });
		logger.debug('<<< Exiting actionSelectRelated()');
    }

    /**
     * @private
     */
    setupCreateAvailability() {
		logger.debug('>>> Entering setupCreateAvailability()');
        if (!this.link || !this.entityType || !this.model) {
            return;
        }

        const model = this.model;

        const entityType = model.getLinkParam(this.link, 'entity');
		logger.debug(`setupCreateAvailability(): entityType → ${entityType}`);
        const foreignLink = model.getLinkParam(this.link, 'foreign');
		logger.debug(`setupCreateAvailability(): foreignLink → ${foreignLink}`);

        if (!entityType || !foreignLink) {
            return;
        }

        const readOnly = this.getMetadata().get(`entityDefs.${entityType}.fields.${foreignLink}.readOnly`);
		logger.debug(`setupCreateAvailability(): readOnly → ${readOnly}`);

        if (!readOnly) {
            return;
        }

        this.defs.create = false;
		logger.debug('<<< Exiting setupCreateAvailability()');
    }
}

export default RelationshipPanelView;
