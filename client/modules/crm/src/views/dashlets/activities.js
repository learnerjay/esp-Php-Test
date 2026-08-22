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
import MultiCollection from 'multi-collection';
import RecordModalHelper from 'helpers/record-modal';
const logger = console;

class ActivitiesDashletView extends BaseDashletView {

    name = 'Activities'

    // language=Handlebars
    templateContent = '<div class="list-container">{{{list}}}</div>'

    rowActionsView = 'crm:views/record/row-actions/activities-dashlet'

    defaultListLayout = {
        rows: [
            [
                {
                    name: 'ico',
                    view: 'crm:views/fields/ico',
                    params: {
                        notRelationship: true,
                    },
                },
                {
                    name: 'name',
                    link: true,
                },
            ],
            [
                {
                    name: 'dateStart',
                    soft: true
                },
                {
                    name: 'parent',
                },
            ],
        ],
    }

    listLayoutEntityTypeMap = {
        Task: {
            rows: [
                [
                    {
                        name: 'ico',
                        view: 'crm:views/fields/ico',
                        params: {
                            notRelationship: true
                        },
                    },
                    {
                        name: 'name',
                        link: true,
                    },
                ],
                [
                    {
                        name: 'status',
                    },
                    {
                        name: 'dateEnd',
                        soft: true
                    },
                    {
                        name: 'priority',
                        view: 'crm:views/task/fields/priority-for-dashlet',
                    },
                    {
                        name: 'parent',
                    },
                ],
            ]
        }
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.seeds = {};

        this.scopeList = this.getOption('enabledScopeList') || [];
		logger.debug(`setup(): this.seeds → ${this.seeds}`);

        this.listLayout = {};

        this.scopeList.forEach((item) => {
			logger.debug(`setup(): this.listLayout → ${this.listLayout}`);
            if (item in this.listLayoutEntityTypeMap) {
                this.listLayout[item] = this.listLayoutEntityTypeMap[item];

                return;
            }

            this.listLayout[item] = this.defaultListLayout;
        });

        this.wait(true);
        let i = 0;

        this.scopeList.forEach(scope => {
            this.getModelFactory().create(scope, seed => {
                this.seeds[scope] = seed;

                i++;

                if (i === this.scopeList.length) {
                    this.wait(false);
                }
            });
        });

        this.scopeList.slice(0).reverse().forEach(scope => {
            if (this.getAcl().checkScope(scope, 'create')) {
				logger.debug('<<< Exiting setup()');
                this.actionList.unshift({
                    name: 'createActivity',
                    text: this.translate('Create ' + scope, 'labels', scope),
                    iconClass: 'fas fa-plus',
                    url: '#' + scope + '/create',
                    data: {
                        scope: scope,
                    },
                });
            }
        });
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.collection = new MultiCollection();
        this.collection.seeds = this.seeds;
		const _start_afterRender = Date.now();
        this.collection.url = 'Activities/upcoming';
        this.collection.maxSize = this.getOption('displayRecords') ||
            this.getConfig().get('recordsPerPageSmall') || 5;
        this.collection.data.entityTypeList = this.scopeList;
        this.collection.data.futureDays = this.getOption('futureDays');

        if (this.getOption('includeShared')) {
            this.collection.data.includeShared = true;
        }

        this.listenToOnce(this.collection, 'sync', () => {
            this.createView('list', 'crm:views/record/list-activities-dashlet', {
                selector: '> .list-container',
                pagination: false,
                type: 'list',
                rowActionsView: this.rowActionsView,
                checkboxes: false,
                collection: this.collection,
                multiListLayout: this.listLayout,
            }, view => {
                view.render();
            });
        });

        this.collection.fetch();
		logger.info(`afterRender(): API call took ${Date.now() - _start_afterRender} ms`);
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
        if (!options.skipNotify) {
            Espo.Ui.notifyWait();
			const _start_refreshInternal = Date.now();
        }

        await this.collection.fetch({
            previousTotal: this.collection.total,
            previousDataList: this.collection.models.map(model => {
				logger.info(`refreshInternal(options=${options}): API call took ${Date.now() - _start_refreshInternal} ms`);
                return Espo.Utils.cloneDeep(model.attributes);
            }),
        });

        if (!options.skipNotify) {
            Espo.Ui.notify();
			logger.debug(`<<< Exiting refreshInternal(options=${options})`);
        }
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreateActivity(data) {
		logger.debug(`>>> Entering actionCreateActivity(data=${data})`);
        const scope = data.scope;
        const attributes = {};

        this.populateAttributesAssignedUser(scope, attributes);

        const helper = new RecordModalHelper();

        helper.showCreate(this, {
            entityType: scope,
            attributes: attributes,
            afterSave: () => {
                this.actionRefresh();
				logger.debug(`<<< Exiting actionCreateActivity(data=${data})`);
            },
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreateMeeting() {
		logger.debug('>>> Entering actionCreateMeeting()');
        const attributes = {};

        this.populateAttributesAssignedUser('Meeting', attributes);

        const helper = new RecordModalHelper();

        helper.showCreate(this, {
            entityType: 'Meeting',
            attributes: attributes,
            afterSave: () => {
                this.actionRefresh();
				logger.debug('<<< Exiting actionCreateMeeting()');
            },
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreateCall() {
		logger.debug('>>> Entering actionCreateCall()');
        const attributes = {};

        this.populateAttributesAssignedUser('Call', attributes);

        const helper = new RecordModalHelper();

        helper.showCreate(this, {
            entityType: 'Call',
            attributes: attributes,
            afterSave: () => {
                this.actionRefresh();
				logger.debug('<<< Exiting actionCreateCall()');
            },
        });
    }

    populateAttributesAssignedUser(scope, attributes) {
		logger.debug(`>>> Entering populateAttributesAssignedUser(scope=${scope},attributes=${attributes})`);
        if (this.getMetadata().get(['entityDefs', scope, 'fields', 'assignedUsers'])) {
            attributes['assignedUsersIds'] = [this.getUser().id];
            attributes['assignedUsersNames'] = {};
            attributes['assignedUsersNames'][this.getUser().id] = this.getUser().get('name');
        } else {
            attributes['assignedUserId'] = this.getUser().id;
            attributes['assignedUserName'] = this.getUser().get('name');
			logger.debug(`<<< Exiting populateAttributesAssignedUser(scope=${scope},attributes=${attributes})`);
        }
    }
}

export default ActivitiesDashletView;
