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

import BaseDashletView from 'views/dashlets/abstract/base';
import SearchManager from 'search-manager';
import RecordModal from 'helpers/record-modal';
const logger = console;

class RecordListDashletView extends BaseDashletView {

    templateContent = '<div class="list-container">{{{list}}}</div>'

    /**
     * @protected
     * @type {string[]}
     */
    additionalRowActionList = undefined

    /**
     * A scope.
     * @type {string}
     */
    scope

    listView = null
    listViewColumn = 'views/record/list'
    listViewExpanded = 'views/record/list-expanded'
    layoutType = 'expanded'

    optionsFields = {
        title: {
            type: 'varchar',
            required: true,
        },
        autorefreshInterval: {
            type: 'enumFloat',
            options: [0, 0.5, 1, 2, 5, 10],
        },
        displayRecords: {
            type: 'enumInt',
            options: [3, 4, 5, 10, 15],
        },
    }

    rowActionsView = 'views/record/row-actions/view-and-edit'

    /**
     * @protected
     * @type {boolean}
     */
    hasCollaborators

    init() {
		logger.debug('>>> Entering init()');
        this.name = this.options.name || this.name;
        this.scope = this.getMetadata().get(`dashlets.${this.name}.entityType`) || this.scope;

        this.additionalRowActionList = this.getMetadata().get(`dashlets.${this.name}.rowActionList`) ||
            this.additionalRowActionList;

		logger.debug(`init(): this.name → ${this.name}`);
        this.hasCollaborators = !!this.getMetadata().get(`scopes.${this.scope}.collaborators`);

        super.init();
		logger.debug('<<< Exiting init()');
    }

    checkAccess() {
		logger.debug('>>> Entering checkAccess()');
		logger.debug('<<< Exiting checkAccess()');
        return this.getAcl().check(this.scope, 'read');
    }

    /**
     * @return {module:search-manager~data}
     */
    getSearchData() {
		logger.debug('>>> Entering getSearchData()');
        /** @type {module:search-manager~data} */
        const data = Espo.Utils.cloneDeep(this.getOption('searchData'));
		logger.debug(`getSearchData(): data → ${data}`);

        if (!this.hasCollaborators) {
            return data;
        }

        if (this.getOption('includeShared')) {
            if (!data.bool) {
                data.bool = {};
				logger.debug(`getSearchData(): data.bool → ${data.bool}`);
            }

            data.bool.shared = true;
        }

		logger.debug('<<< Exiting getSearchData()');
        return data;
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.getCollectionFactory().create(this.scope, collection => {
            const searchData = this.getSearchData();
			logger.debug(`afterRender(): searchData → ${searchData}`);

            this.searchManager = new SearchManager(collection, {defaultData: searchData});

            if (!this.scope) {
                this.$el.find('.list-container')
                    .html(this.translate('selectEntityType', 'messages', 'DashletOptions'));

                return;
            }

            if (!this.checkAccess()) {
                this.$el.find('.list-container').html(this.translate('No Access'));

                return;
            }

            if (this.collectionUrl) {
                collection.url = this.collectionUrl;
				logger.debug(`afterRender(): collection.url → ${collection.url}`);
            }

            this.collection = collection;

			logger.debug(`afterRender(): this.collection → ${this.collection}`);
            collection.orderBy = this.getOption('orderBy') || this.getOption('sortBy') || this.collection.orderBy;

            if (this.getOption('orderBy')) {
                collection.order = 'asc';
				logger.debug(`afterRender(): collection.order → ${collection.order}`);
            }

            if (this.hasOption('asc')) {
                collection.order = this.getOption('asc') ? 'asc' : false;
            }

            if (this.getOption('sortDirection') === 'asc') {
                collection.order = 'asc';
            } else if (this.getOption('sortDirection') === 'desc') {
                collection.order = 'desc';
            }

            if (this.getOption('order') === 'asc') {
                collection.order = 'asc';
            }
            else if (this.getOption('order') === 'desc') {
                collection.order = 'desc';
            }

            collection.maxSize = this.getOption('displayRecords');
            collection.where = this.searchManager.getWhere();

            const viewName = this.listView || ((this.layoutType === 'expanded') ?
                this.listViewExpanded : this.listViewColumn);

            this.createView('list', viewName, {
                collection: collection,
                selector: '.list-container',
                pagination: !!this.getOption('pagination'),
                type: 'listDashlet',
                rowActionsView: this.rowActionsView,
                checkboxes: false,
                showMore: true,
                listLayout: this.getOption(this.layoutType + 'Layout'),
                skipBuildRows: true,
                additionalRowActionList: this.additionalRowActionList,
            }, (view) => {
                view.getSelectAttributeList(selectAttributeList => {
					logger.debug(`afterRender(): viewName → ${viewName}`);
                    if (selectAttributeList) {
                        collection.data.select = selectAttributeList.join(',');
                    }

                    collection.fetch();
                });
            });
        });
		logger.info(`afterRender(): API call took ${Date.now() - _start_afterRender} ms`);
    }

    setupActionList() {
		logger.debug('>>> Entering setupActionList()');
        if (this.scope && this.getAcl().checkScope(this.scope, 'create')) {
            this.actionList.unshift({
                name: 'create',
                text: this.translate('Create ' + this.scope, 'labels', this.scope),
                iconClass: 'fas fa-plus',
                url: `#${this.scope}/create`,
            });
			logger.debug('<<< Exiting setupActionList()');
        }
    }

    actionRefresh() {
		logger.debug('>>> Entering actionRefresh()');
        this.refreshInternal();
		logger.debug('<<< Exiting actionRefresh()');
    }

    autoRefresh() {
		logger.debug('>>> Entering autoRefresh()');
        this.refreshInternal({skipNotify: true});
		logger.debug('<<< Exiting autoRefresh()');
    }

    /**
     * @private
     * @param {{skipNotify?: boolean}} [options]
     * @return {Promise<void>}
     */
    async refreshInternal(options = {}) {
		logger.debug(`>>> Entering refreshInternal(options=${options})`);
        if (!this.collection) {
            return;
        }

		const _start_refreshInternal = Date.now();
        if (!options.skipNotify) {
            Espo.Ui.notifyWait();
        }

        this.collection.where = this.searchManager.getWhere();

        await this.collection.fetch({
            previousDataList: this.collection.models.map(model => {
				logger.info(`refreshInternal(options=${options}): API call took ${Date.now() - _start_refreshInternal} ms`);
                return Espo.Utils.cloneDeep(model.attributes);
            }),
        });

        if (!options.skipNotify) {
            Espo.Ui.notify();
        }
		logger.debug(`<<< Exiting refreshInternal(options=${options})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreate() {
		logger.debug('>>> Entering actionCreate()');
        const attributes = this.getCreateAttributes() || {};

		logger.debug(`actionCreate(): attributes → ${attributes}`);
        if (this.getOption('populateAssignedUser')) {
            if (this.getMetadata().get(['entityDefs', this.scope, 'fields', 'assignedUsers'])) {
                attributes['assignedUsersIds'] = [this.getUser().id];
                attributes['assignedUsersNames'] = {};
                attributes['assignedUsersNames'][this.getUser().id] = this.getUser().get('name');
            } else {
                attributes['assignedUserId'] = this.getUser().id;
                attributes['assignedUserName'] = this.getUser().get('name');
            }
        }

		logger.debug('<<< Exiting actionCreate()');
        const helper = new RecordModal();

        helper.showCreate(this, {
            entityType: this.scope,
            attributes: attributes,
            afterSave: () => this.actionRefresh(),
        });
    }

    getCreateAttributes() {}

    getColor() {
		logger.debug('>>> Entering getColor()');
        if (!this.scope) {
		logger.debug('<<< Exiting getColor()');
            return null;
        }

        return this.getMetadata().get(`clientDefs.${this.scope}.color`);
    }
}

export default RecordListDashletView;
