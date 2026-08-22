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

import SelectRecordsModal from 'views/modals/select-records';
const logger = console;

class SelectRecordsWithCategoriesModalView extends SelectRecordsModal {

    template = 'modals/select-records-with-categories'

    /**
     * @private
     * @type {string}
     */
    categoryField = 'category'

    /**
     * @private
     * @type {string}
     */
    categoryFilterType = 'inCategory'

    /**
     * @private
     * @type {string}
     */
    categoryScope

    /**
     * @private
     * @type {boolean}
     */
    isExpanded = true

    /**
     * @protected
     * @type {boolean}
     */
    isCategoryMultiple

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            categoriesDisabled: this.categoriesDisabled,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        // noinspection JSUnresolvedReference
        this.scope = this.entityType = this.options.scope || this.scope || this.options.entityType;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.categoryScope = this.categoryScope || this.scope + 'Category';
        this.categoryField = this.getMetadata().get(`scopes.${this.categoryScope}.categoryField`) || this.categoryField;

        this.isCategoryMultiple = this.getMetadata()
            .get(`entityDefs.${this.scope}.fields.${this.categoryField}.type`) === 'linkMultiple';

        this.categoriesDisabled = this.categoriesDisabled ||
           this.getMetadata().get(['scopes',  this.categoryScope, 'disabled']) ||
           !this.getAcl().checkScope(this.categoryScope);
		logger.debug(`setup(): this.categoryScope → ${this.categoryScope}`);
		logger.debug(`setup(): this.categoriesDisabled → ${this.categoriesDisabled}`);

        super.setup();

        this.addActionHandler('toggleExpandedFromNavigation', () => this.actionToggleExpandedFromNavigation());
		logger.debug('<<< Exiting setup()');
    }

    setupList() {
		logger.debug('>>> Entering setupList()');
        if (!this.categoriesDisabled) {
            this.setupCategories();
        }

        super.setupList();
		logger.debug('<<< Exiting setupList()');
    }

    setupCategories() {
		logger.debug('>>> Entering setupCategories()');
        this.getCollectionFactory().create(this.categoryScope, collection => {
            this.treeCollection = collection;

			logger.debug(`setupCategories(): this.treeCollection → ${this.treeCollection}`);
            collection.url = collection.entityType + '/action/listTree';
			logger.debug(`setupCategories(): collection.url → ${collection.url}`);
            collection.data.onlyNotEmpty = true;

			logger.debug('<<< Exiting setupCategories()');
            collection.fetch()
                .then(() => this.createCategoriesView());
        });
		const _start_setupCategories = Date.now();
    }

    /**
     * @protected
     * @return {import('views/record/list-tree').default}
     */
    getCategoriesView() {
		logger.debug('>>> Entering getCategoriesView()');
		logger.debug('<<< Exiting getCategoriesView()');
        return this.getView('categories');
    }

    createCategoriesView() {
		logger.debug('>>> Entering createCategoriesView()');
        this.createView('categories', 'views/record/list-tree', {
            collection: this.treeCollection,
            selector: '.categories-container',
            selectable: true,
            readOnly: true,
            showRoot: true,
            buttonsDisabled: true,
            checkboxes: false,
            isExpanded: this.isExpanded,
        }, view => {
            if (this.isRendered()) {
                view.render();
            } else {
                this.listenToOnce(this, 'after:render', () => view.render());
            }

            this.listenTo(view, 'select', model => {
                this.currentCategoryId = null;
                this.currentCategoryName = '';
				logger.debug(`createCategoriesView(): this.currentCategoryId → ${this.currentCategoryId}`);

                if (model && model.id) {
					logger.debug(`createCategoriesView(): this.currentCategoryName → ${this.currentCategoryName}`);
                    this.currentCategoryId = model.id;
                    this.currentCategoryName = model.get('name');
                }

                this.applyCategoryToCollection();

                Espo.Ui.notifyWait();

				logger.debug('<<< Exiting createCategoriesView()');
                this.collection.fetch()
                    .then(() => Espo.Ui.notify(false));
            });
        });
		const _start_createCategoriesView = Date.now();
    }

    /**
     * @private
     */
    async actionToggleExpandedFromNavigation() {
		logger.debug('>>> Entering actionToggleExpandedFromNavigation()');
        this.isExpanded = !this.isExpanded;

		const _start_actionToggleExpandedFromNavigation = Date.now();
        /** @type {HTMLAnchorElement} */
        const a = this.element.querySelector('a[data-role="expandButtonContainer"]');
		logger.debug(`actionToggleExpandedFromNavigation(): a → ${a}`);
		logger.debug(`actionToggleExpandedFromNavigation(): this.isExpanded → ${this.isExpanded}`);

        if (a) {
            a.classList.add('disabled');
        }

        this.applyCategoryToCollection();
        this.getCategoriesView().isExpanded = this.isExpanded;

        Espo.Ui.notifyWait();

        await this.collection.fetch();

		logger.info(`actionToggleExpandedFromNavigation(): API call took ${Date.now() - _start_actionToggleExpandedFromNavigation} ms`);
        this.getCategoriesView().reRender().then(() => {});

        Espo.Ui.notify();
		logger.debug('<<< Exiting actionToggleExpandedFromNavigation()');
    }

    /**
     * @private
     * @todo Move to helper. Together with list view.
     */
    applyCategoryToCollection() {
		logger.debug('>>> Entering applyCategoryToCollection()');
        this.collection.whereFunction = () => {
            let filter;
            const isExpanded = this.isExpanded;

            if (!isExpanded && !this.hasTextFilter()) {
                if (this.isCategoryMultiple) {
                    if (this.currentCategoryId) {
                        filter = {
                            attribute: this.categoryField,
                            type: 'linkedWith',
                            value: [this.currentCategoryId]
                        };
                    }
                    else {
                        filter = {
                            attribute: this.categoryField,
                            type: 'isNotLinked'
                        };
                    }
                }
                else {
                    if (this.currentCategoryId) {
                        filter = {
                            attribute: this.categoryField + 'Id',
                            type: 'equals',
                            value: this.currentCategoryId
                        };
                    }
                    else {
                        filter = {
                            attribute: this.categoryField + 'Id',
                            type: 'isNull'
                        };
                    }
                }
            }
            else {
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
        };
    }

    /**
     * @private
     * @return {boolean}
     */
    hasTextFilter() {
		logger.debug('>>> Entering hasTextFilter()');
		logger.debug('<<< Exiting hasTextFilter()');
        return !!this.collection.data.textFilter ||
            (
                this.collection.where &&
                this.collection.where.find(it => it.type === 'textFilter')
            );
    }
}

// noinspection JSUnusedGlobalSymbols
export default SelectRecordsWithCategoriesModalView;
