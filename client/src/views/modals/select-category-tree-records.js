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

import SelectRecordsModalView from 'views/modals/select-records';
import SearchManager from 'search-manager';
const logger = console;

class SelectCategoryTreeRecordsModalView extends SelectRecordsModalView {

    setup() {
		logger.debug('>>> Entering setup()');
        this.filters = this.options.filters || {};
        this.boolFilterList = this.options.boolFilterList || {};
        this.primaryFilterName = this.options.primaryFilterName || null;
		logger.debug(`setup(): this.filters → ${this.filters}`);

        if ('multiple' in this.options) {
			logger.debug(`setup(): this.boolFilterList → ${this.boolFilterList}`);
            this.multiple = this.options.multiple;
        }

		logger.debug(`setup(): this.primaryFilterName → ${this.primaryFilterName}`);
		logger.debug(`setup(): this.multiple → ${this.multiple}`);
        this.createButton = false;
        this.massRelateEnabled = this.options.massRelateEnabled;

		logger.debug(`setup(): this.createButton → ${this.createButton}`);
        this.buttonList = [
            {
                name: 'cancel',
                label: 'Cancel',
            }
        ];

		logger.debug(`setup(): this.massRelateEnabled → ${this.massRelateEnabled}`);
		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        if (this.multiple) {
            this.buttonList.unshift({
                name: 'select',
                style: 'danger',
                label: 'Select',
                onClick: dialog => {
                    const listView = this.getRecordView();

                    if (listView.allResultIsChecked) {
						logger.debug(`setup(): listView → ${listView}`);
                        const data = {
                            massRelate: true,
                            where: listView.getWhereForAllResult(),
                            searchParams: this.collection.data,
                        };

						logger.debug(`setup(): data → ${data}`);
                        this.trigger('select', data);

                        if (this.options.onMassSelect) {
                            this.options.onMassSelect(data);
                        }
                    } else {
                        const list = listView.getSelected();
						logger.debug(`setup(): list → ${list}`);

                        if (list.length) {
                            this.trigger('select', list);

                            if (this.options.onSelect) {
                                this.options.onSelect(list);
                            }
                        }
                    }

                    dialog.close();
                },
            });
        }

        // noinspection JSUnresolvedReference
        this.scope = this.entityType = this.options.entityType || this.options.scope;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.$header = $('<span>');

        this.$header.append(
            $('<span>').text(
                this.translate('Select') + ' · ' +
                this.getLanguage().translate(this.entityType, 'scopeNamesPlural')
            )
        );

        this.$header.prepend(
            this.getHelper().getScopeColorIconHtml(this.entityType)
        );

        this.waitForView('list');

        this.getCollectionFactory().create(this.entityType, collection => {
            collection.maxSize = this.getConfig().get('recordsPerPageSelect') || 5;

            this.collection = collection;

			logger.debug(`setup(): this.collection → ${this.collection}`);
            const searchManager = new SearchManager(collection);
			logger.debug(`setup(): searchManager → ${searchManager}`);

            searchManager.emptyOnReset = true;
			logger.debug(`setup(): searchManager.emptyOnReset → ${searchManager.emptyOnReset}`);

            if (this.filters) {
                searchManager.setAdvanced(this.filters);
            }

            if (this.boolFilterList) {
                searchManager.setBool(this.boolFilterList);
            }

            if (this.primaryFilterName) {
                searchManager.setPrimary(this.primaryFilterName);
            }

            collection.where = searchManager.getWhere();
            collection.url = collection.entityType + '/action/listTree';
			logger.debug(`setup(): collection.url → ${collection.url}`);

            const viewName =
                this.getMetadata().get(`clientDefs.${this.entityType}.recordViews.listSelectCategoryTree`) ||
                'views/record/list-tree';

            this.listenToOnce(collection, 'sync', () => {
                this.createView('list', viewName, {
                    collection: collection,
                    fullSelector: this.containerSelector + ' .list-container',
                    readOnly: true,
                    selectable: true,
                    checkboxes: this.multiple,
                    massActionsDisabled: true,
                    searchManager: searchManager,
                    checkAllResultDisabled: true,
                    buttonsDisabled: true,
                }, listView => {
                    listView.once('select', models => {
                        if (!Array.isArray(models)) {
                            models = [models];
                        }

                        this.trigger('select', models);

                        if (this.options.onSelect) {
                            this.options.onSelect(models);
                        }

                        this.close();
                    });
                });
            });

            collection.fetch();
        });
		logger.debug('<<< Exiting setup()');
    }
}

// noinspection JSUnusedGlobalSymbols
export default SelectCategoryTreeRecordsModalView;
