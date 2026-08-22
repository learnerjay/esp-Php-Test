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

/** @module views/record/list-nested-categories */

import View from 'view';
import RecordModalHelper from 'helpers/record-modal';
const logger = console;

class ListNestedCategoriesRecordView extends View {

    template = 'record/list-nested-categories'

    isLoading = false

    events = {
        'click .action': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            Espo.Utils.handleAction(this, e.originalEvent, e.currentTarget);
			logger.debug(`<<< Exiting function(e=${e})`);
        },
    }

    /**
     * @type {import('collections/tree').default}
     */
    collection

    constructor(options) {
        super(options);
		logger.debug(`>>> Entering constructor(options=${options})`);

        this.collection = options.collection;
		logger.debug(`constructor(options=${options}): this.collection → ${this.collection}`);
    }

    /**
     * @type {import('collection').default}
     */
    itemCollection

    /**
     * @type {boolean}
     */
    hasNavigationPanel

    /**
     * @type {boolean}
     */
    isExpanded

    /**
     * @protected
     * @type {string}
     */
    subjectEntityType

    /**
     * @protected
     * @type {string}
     */
    categoryEntityType

    /**
     * @private
     */
    showCreate

    data() {
		logger.debug('>>> Entering data()');
        const data = {};

        if (!this.isLoading) {
            data.list = this.getDataList();
        }

        data.scope = this.collection.entityType;
		logger.debug(`data(): data.scope → ${data.scope}`);
		logger.debug(`data(): data.isLoading → ${data.isLoading}`);
		logger.debug(`data(): data.currentId → ${data.currentId}`);
		logger.debug(`data(): data.currentName → ${data.currentName}`);
		logger.debug(`data(): data.categoryData → ${data.categoryData}`);
		logger.debug(`data(): data.showFolders → ${data.showFolders}`);
		logger.debug(`data(): data.hasExpandedToggler → ${data.hasExpandedToggler}`);
		logger.debug(`data(): data.showEditLink → ${data.showEditLink}`);
		logger.debug(`data(): data.showCreate → ${data.showCreate}`);
		logger.debug(`data(): data.hasNavigationPanel → ${data.hasNavigationPanel}`);
        data.isExpanded = this.isExpanded;
		logger.debug(`data(): data.isExpanded → ${data.isExpanded}`);
        data.isLoading = this.isLoading;
        data.currentId = this.collection.currentCategoryId;
        data.currentName = this.collection.currentCategoryName;
        data.categoryData = this.collection.categoryData;
        data.showFolders = !this.isExpanded;
        data.hasExpandedToggler = this.options.hasExpandedToggler;
        data.showEditLink = this.options.showEditLink;
        data.showCreate = this.showCreate;
        data.hasNavigationPanel = this.hasNavigationPanel;

        data.createCategoryLabel =
            this.translate(`Create ${this.categoryEntityType}`, 'labels', this.categoryEntityType);

        const categoryData = this.collection.categoryData || {};

        if (this.showCreate) {
            data.createLink = `#${this.categoryEntityType}/create`;
			logger.debug(`data(): data.createLink → ${data.createLink}`);

            let createReturnUrl = `#${this.subjectEntityType}`;

            if (categoryData.id) {
                createReturnUrl += `/list/categoryId=${categoryData.id}`;
            }

            data.createLink +=  `?returnUrl=${encodeURIComponent(createReturnUrl)}`;

            if (categoryData.id) {
                data.createLink += `&parentId=${categoryData.id}&parentName=${categoryData.name}`;
            }
        }

        data.upperLink = categoryData.upperId ?
            '#' + this.subjectEntityType + '/list/categoryId=' + categoryData.upperId:
            '#' + this.subjectEntityType;
			logger.debug(`data(): data.upperLink → ${data.upperLink}`);

        if (this.options.primaryFilter) {
            const part = 'primaryFilter=' + this.getHelper().escapeString(this.options.primaryFilter);
			logger.debug(`data(): part → ${part}`);

            if (categoryData.upperId) {
                data.upperLink += '&' + part;
            } else {
                data.upperLink += '/list/' + part;
            }
        }

        data.isExpandedResult = data.isExpanded ||
            this.itemCollection.data.textFilter ||
            (
                this.itemCollection.where &&
                this.itemCollection.where.find(it => it.type === 'textFilter')
            );

		logger.debug(`data(): data.isExpandedResult → ${data.isExpandedResult}`);
		logger.debug('<<< Exiting data()');
        return data;
    }

    /**
     * @private
     * @return {{
     *     id: string,
     *     name: string,
     *     recordCount: number,
     *     isEmpty: boolean,
     *     link: string,
     * }[]}
     */
    getDataList() {
		logger.debug('>>> Entering getDataList()');
        const list = [];

        this.collection.forEach(model => {
            let url = `#${this.subjectEntityType}/list/categoryId=${model.id}`;

            if (this.options.primaryFilter) {
                url += '&primaryFilter=' + this.getHelper().escapeString(this.options.primaryFilter);
            }

            const o = {
                id: model.id,
                name: model.get('name'),
                recordCount: model.get('recordCount'),
                isEmpty: model.get('isEmpty'),
                link: url,
            };

            list.push(o);
        });

		logger.debug('<<< Exiting getDataList()');
        return list;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.isExpanded = this.options.isExpanded;
        this.subjectEntityType = this.options.subjectEntityType;
        this.hasNavigationPanel = this.options.hasNavigationPanel;
		logger.debug(`setup(): this.isExpanded → ${this.isExpanded}`);
        this.itemCollection = this.options.itemCollection;

		logger.debug(`setup(): this.subjectEntityType → ${this.subjectEntityType}`);
        this.categoryEntityType = this.collection.entityType;

		logger.debug(`setup(): this.hasNavigationPanel → ${this.hasNavigationPanel}`);
        this.showCreate = this.getAcl().check(this.categoryEntityType, 'create');

        this.listenTo(this.collection, 'sync', () => this.reRender());
		logger.debug(`setup(): this.itemCollection → ${this.itemCollection}`);
        this.listenTo(this.itemCollection, 'sync', () => this.reRender());

		logger.debug(`setup(): this.categoryEntityType → ${this.categoryEntityType}`);
        this.addActionHandler('createCategory', event => this.handleCreateCategory(event));
		logger.debug('<<< Exiting setup()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionShowMore() {
		logger.debug('>>> Entering actionShowMore()');
        this.$el.find('.category-item.show-more').addClass('hidden');

        this.collection.fetch({
            remove: false,
            more: true,
        });
		const _startApi_actionShowMore = Date.now();
    }

    /**
     * @param {MouseEvent} event
     * @private
     */
    async handleCreateCategory(event) {
		logger.debug(`>>> Entering handleCreateCategory(event=${event})`);
        event.preventDefault();

        const categoryData = this.collection.categoryData || {};

        const view = await new RecordModalHelper().showCreate(this, {
            entityType: this.categoryEntityType,
            attributes: {
                parentId: categoryData.id ?? null,
                parentName: categoryData.name ?? null,
            },
            rootUrl: this.getRouter().getCurrentUrl(),
            afterSave: () => {
                this.collection.fetch();
				const _start_handleCreateCategory = Date.now();
            },
        });

		logger.info(`handleCreateCategory(event=${event}): API call took ${Date.now() - _start_handleCreateCategory} ms`);
        await view.render();
		logger.debug(`<<< Exiting handleCreateCategory(event=${event})`);
    }
}

// noinspection JSUnusedGlobalSymbols
export default ListNestedCategoriesRecordView;
