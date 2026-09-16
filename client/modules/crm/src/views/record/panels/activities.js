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

import RelationshipPanelView from 'views/record/panels/relationship';
import MultiCollection from 'multi-collection';
import RecordModal from 'helpers/record-modal';
const logger = console;

class ActivitiesPanelView extends RelationshipPanelView {

    name = 'activities'
    orderBy = 'dateStart'
    serviceName = 'Activities'
    order = 'desc'
    rowActionsView = 'crm:views/record/row-actions/activities'
    relatedListFiltersDisabled = true
    buttonMaxCount = null

    /**
     * @type {Array<module:views/record/panels-container~action|false>}
     */
    actionList = [
        {
            action: 'composeEmail',
            label: 'Compose Email',
            acl: 'create',
            aclScope: 'Email',
            iconClass: 'far fa-envelope',
        },
    ]

    listLayout = {}

    defaultListLayout = {
        rows: [
            [
                {name: 'ico', view: 'crm:views/fields/ico'},
                {name: 'name', link: true, view: 'views/event/fields/name-for-history'},
            ],
            [
                {
                    name: 'dateStart',
                    soft: true
                },
                {
                    name: 'assignedUser',
                }
            ]
        ]
    }

    BUTTON_MAX_COUNT = 3

    setup() {
		logger.info('>>> Entering setup()');
        this.scopeList = this.getConfig().get(this.name + 'EntityList') || [];

        this.buttonMaxCount = this.getConfig().get('activitiesCreateButtonMaxCount');

        if (typeof this.buttonMaxCount === 'undefined') {
            this.buttonMaxCount = this.BUTTON_MAX_COUNT;
        }

		logger.debug(`setup(): this.buttonMaxCount → ${this.buttonMaxCount}`);
        this.listLayout = Espo.Utils.cloneDeep(this.listLayout);

        this.defs.create = true;

        this.createAvailabilityHash = {};
        this.entityTypeLinkMap = {};
		logger.debug(`setup(): this.createAvailabilityHash → ${this.createAvailabilityHash}`);
        this.createEntityTypeStatusMap = {};

		logger.debug(`setup(): this.entityTypeLinkMap → ${this.entityTypeLinkMap}`);
        this.setupActionList();
        this.setupFinalActionList();
		logger.debug(`setup(): this.createEntityTypeStatusMap → ${this.createEntityTypeStatusMap}`);
        this.setupSorting();

        this.scopeList.forEach(item => {
            if (!(item in this.listLayout)) {
                this.listLayout[item] = this.defaultListLayout;
            }
        });

        this.url = this.serviceName + '/' + this.model.entityType + '/' + this.model.id + '/' + this.name;

		logger.debug(`setup(): this.url → ${this.url}`);
        this.seeds = {};

		logger.debug(`setup(): this.seeds → ${this.seeds}`);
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

        if (this.scopeList.length === 0) {
            this.wait(false);
        }

        this.filterList = [];

		logger.debug(`setup(): this.filterList → ${this.filterList}`);
        /*this.scopeList.forEach(item => {
            if (!this.getAcl().check(item)) {
                return;
            }

            if (!this.getAcl().check(item, 'read')) {
                return;
            }

            if (this.getMetadata().get(['scopes', item, 'disabled'])) {
                return;
            }

            this.filterList.push(item);
        });*/

        if (this.filterList.length) {
            this.filterList.unshift('all');
        }

        if (this.filterList && this.filterList.length) {
            this.filter = this.getStoredFilter();
        }

        this.setupFilterActions();

        this.setupTitle();

        this.collection = new MultiCollection();
        this.collection.seeds = this.seeds;
        this.collection.url = this.url;
        this.collection.orderBy = this.orderBy;
        this.collection.order = this.order;
        this.collection.maxSize = this.getConfig().get('recordsPerPageSmall') || 5;

        let events = `update-related:activities update-all`;

        for (const entityType of this.scopeList) {
            const link = this.entityTypeLinkMap[entityType];

            if (!link) {
                continue;
            }

            events += ` update-related:${link}`;
        }

        if (this.name === 'history') {
            events += ' update-related:emails';
        }

        this.listenTo(this.model, events, () => this.collection.fetch());
		const _startApi_setup_78 = Date.now();
		logger.debug(`setup(): API call took ${Date.now() - _startApi_setup_78} ms`);

        this.setFilter(this.filter);

        this.once('show', () => {
            if (!this.isRendered() && !this.isBeingRendered()) {
                this.collection.fetch();
				logger.info('<<< Exiting setup()');
            }
        });
    }

    translateFilter(name) {
		logger.info(`>>> Entering translateFilter(name=${name})`);
        if (name === 'all') {
            return this.translate(name, 'presetFilters');
        }

		logger.info(`<<< Exiting translateFilter(name=${name})`);
        return this.translate(name, 'scopeNamesPlural');
    }

    isCreateAvailable(scope) {
		logger.info(`>>> Entering isCreateAvailable(scope=${scope})`);
		logger.info(`<<< Exiting isCreateAvailable(scope=${scope})`);
        return this.createAvailabilityHash[scope];
    }

    setupActionList() {
		logger.info('>>> Entering setupActionList()');
        if (this.name === 'activities' && this.buttonMaxCount) {
            this.buttonList.push({
                action: 'composeEmail',
                title: 'Compose Email',
                acl: 'create',
                aclScope: 'Email',
                html: $('<span>')
                    .addClass(this.getMetadata().get(['clientDefs', 'Email', 'iconClass']))
                    .get(0).outerHTML,
            });
        }

        this.scopeList.forEach(scope => {
            if (!this.getMetadata().get(['clientDefs', scope, 'activityDefs', this.name + 'Create'])) {
                return;
            }

            if (!this.getAcl().checkScope(scope, 'create')) {
                return;
            }

            const label = (this.name === 'history' ? 'Log' : 'Schedule') + ' ' + scope;
			logger.debug(`setupActionList(): label → ${label}`);

            const o = {
                action: 'createActivity',
                text: this.translate(label, 'labels', scope),
                data: {},
                acl: 'create',
                aclScope: scope,
                iconClass: 'fas fa-plus',
            };

			logger.debug(`setupActionList(): o.data → ${o.data}`);
            const link = this.getMetadata().get(['clientDefs', scope, 'activityDefs', 'link']);
			logger.debug(`setupActionList(): link → ${link}`);

            if (link) {
                o.data.link = link;

                this.entityTypeLinkMap[scope] = link;

                if (!this.model.hasLink(link)) {
                    return;
                }
            } else {
                o.data.scope = scope;

                if (
                    this.model.entityType !== 'User' &&
                    !this.checkParentTypeAvailability(scope, this.model.entityType)
                ) {
					logger.info(`>>> Entering checkParentTypeAvailability(scope=${scope},parentType=${parentType})`);
					logger.info(`<<< Exiting checkParentTypeAvailability(scope=${scope},parentType=${parentType})`);
                    return;
                }
            }

            this.createAvailabilityHash[scope] = true;

            o.data = o.data || {};

            if (!o.data.status) {
                const statusList = this.getMetadata().get(['scopes', scope, this.name + 'StatusList']);
				logger.debug(`setupActionList(): statusList → ${statusList}`);

                if (statusList && statusList.length) {
                    o.data.status = statusList[0];
                }
            }

            this.createEntityTypeStatusMap[scope] = o.data.status;
            this.actionList.push(o);

            if (
                this.name === 'activities' &&
                this.buttonList.length < this.buttonMaxCount
            ) {
                const ob = Espo.Utils.cloneDeep(o);
				logger.debug(`setupActionList(): ob → ${ob}`);
				logger.debug(`setupActionList(): ob.title → ${ob.title}`);

                const iconClass = this.getMetadata().get(['clientDefs', scope, 'iconClass']);
				logger.debug(`setupActionList(): iconClass → ${iconClass}`);

                if (iconClass) {
                    ob.title = label;
                    ob.html = $('<span>').addClass(iconClass).get(0).outerHTML;

                    this.buttonList.push(ob);
					logger.info('<<< Exiting setupActionList()');
                }
            }
        });
    }

    setupFinalActionList() {
		logger.info('>>> Entering setupFinalActionList()');
        this.scopeList.forEach((scope, i) => {
            if (i === 0 && this.actionList.length) {
                this.actionList.push(false);
            }

            if (!this.getAcl().checkScope(scope, 'read')) {
                return;
            }

            const o = {
                action: 'viewRelatedList',
                html: $('<span>')
                    .append(
                        $('<span>').text(this.translate(scope, 'scopeNamesPlural')),
                    )
                    .get(0).innerHTML,
                data: {
                    scope: scope,
                },
                acl: 'read',
                aclScope: scope,
                iconClass: 'fas fa-align-justify',
            };

            this.actionList.push(o);
        });
		logger.info('<<< Exiting setupFinalActionList()');
    }

    setFilter(filter) {
		logger.info(`>>> Entering setFilter(filter=${filter})`);
        this.filter = filter;

		logger.debug(`setFilter(filter=${filter}): filter → ${filter}`);
		logger.debug(`setFilter(filter=${filter}): this.filter → ${this.filter}`);
        this.collection.data.entityType = null;

        if (filter && filter !== 'all') {
            this.collection.data.entityType = this.filter;
			logger.info(`<<< Exiting setFilter(filter=${filter})`);
        }
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        const afterFetch = () => {
			logger.info('>>> Entering afterFetch()');
            this.createView('list', 'views/record/list-expanded', {
                selector: '> .list-container',
                pagination: false,
                type: 'listRelationship',
                rowActionsView: this.rowActionsView,
                checkboxes: false,
                collection: this.collection,
                multiListLayout: this.listLayout,
            }, (view) => {
                view.render();
				const _start_afterRender_331 = Date.now();

                this.listenTo(view, 'after:save', () => {
                    this.model.trigger('update-related:activities')
                });
            });
			logger.info('<<< Exiting afterFetch()');
        };

        if (!this.disabled) {
            this.collection
                .fetch()
                .then(() => afterFetch());
        }
        else {
			logger.debug(`afterRender(): API call took ${Date.now() - _start_afterRender_331} ms`);
            this.once('show', () => {
				logger.info('<<< Exiting afterRender()');
                this.collection
                    .fetch()
                    .then(() => afterFetch())
            });
        }
    }

    getCreateActivityAttributes(scope, data, callback) {
		logger.info(`>>> Entering getCreateActivityAttributes(scope=${scope},data=${data},callback=${callback})`);
        data = data || {};

		logger.debug(`getCreateActivityAttributes(scope=${scope},data=${data},callback=${callback}): data → ${data}`);
        const attributes = {
            status: data.status,
        };

		logger.debug(`getCreateActivityAttributes(scope=${scope},data=${data},callback=${callback}): attributes.usersIds → ${attributes.usersIds}`);
		logger.debug(`getCreateActivityAttributes(scope=${scope},data=${data},callback=${callback}): attributes.usersIdsNames → ${attributes.usersIdsNames}`);
		logger.debug(`getCreateActivityAttributes(scope=${scope},data=${data},callback=${callback}): attributes.assignedUserId → ${attributes.assignedUserId}`);
		logger.debug(`getCreateActivityAttributes(scope=${scope},data=${data},callback=${callback}): attributes.parentType → ${attributes.parentType}`);
        if (this.model.entityType === 'User') {
            const model = /** @type {module:models/user} */this.model;

            if (model.isPortal()) {
                attributes.usersIds = [model.id];

                const usersIdsNames = {};
                usersIdsNames[model.id] = model.get('name')

                attributes.usersIdsNames = usersIdsNames;
            }
            else {
                attributes.assignedUserId = model.id;
                attributes.assignedUserName = model.get('name');
            }
			logger.info(`<<< Exiting getCreateActivityAttributes(scope=${scope},data=${data},callback=${callback})`);
        }
        else {
            if (this.model.entityType === 'Contact') {
                if (this.model.get('accountId') && !this.getConfig().get('b2cMode')) {
                    attributes.parentType = 'Account';
                    attributes.parentId = this.model.get('accountId');
                    attributes.parentName = this.model.get('accountName');
                    if (
                        scope &&
                        !this.getMetadata().get(['entityDefs', scope, 'links', 'contacts']) &&
                        !this.getMetadata().get(['entityDefs', scope, 'links', 'contact'])
                    ) {
                        delete attributes.parentType;
                        delete attributes.parentId;
                        delete attributes.parentName;
                    }
                }
            }
            else if (this.model.entityType === 'Lead') {
                attributes.parentType = 'Lead';
                attributes.parentId = this.model.id;
                attributes.parentName = this.model.get('name');
            }

            if (this.model.entityType !== 'Account' && this.model.has('contactsIds')) {
                attributes.contactsIds = this.model.get('contactsIds');
                attributes.contactsNames = this.model.get('contactsNames');
            }

            if (scope) {
                if (!attributes.parentId) {
                    if (this.checkParentTypeAvailability(scope, this.model.entityType)) {
                        attributes.parentType = this.model.entityType;
                        attributes.parentId = this.model.id;
                        attributes.parentName = this.model.get('name');
                    }
                }
                else {
                    if (attributes.parentType && !this.checkParentTypeAvailability(scope, attributes.parentType)) {
                        attributes.parentType = null;
                        attributes.parentId = null;
                        attributes.parentName = null;
                    }
                }
            }
        }

        callback.call(this, Espo.Utils.cloneDeep(attributes));
    }

    checkParentTypeAvailability(scope, parentType) {
        return (
            this.getMetadata().get(['entityDefs', scope, 'fields', 'parent', 'entityList']) || []
        ).includes(parentType);
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreateRelated(data) {
		logger.info(`>>> Entering actionCreateRelated(data=${data})`);
        data.link = this.entityTypeLinkMap[data.scope];

		logger.debug(`actionCreateRelated(data=${data}): data.link → ${data.link}`);
        if (this.createEntityTypeStatusMap[data.scope]) {
            data.status = this.createEntityTypeStatusMap[data.scope];
			logger.debug(`actionCreateRelated(data=${data}): data.status → ${data.status}`);
        }

        this.actionCreateActivity(data);
		logger.info(`<<< Exiting actionCreateRelated(data=${data})`);
    }

    /**
     * @protected
     * @param {Record} data
     */
    actionCreateActivity(data) {
		logger.info(`>>> Entering actionCreateActivity(data=${data})`);
        const link = data.link;
        let foreignLink;
        let scope;

        if (link) {
            scope = this.model.getLinkParam(link, 'entity');
            foreignLink = this.model.getLinkParam(link, 'foreign');
        } else {
            scope = data.scope;
			logger.debug(`actionCreateActivity(data=${data}): foreignLink → ${foreignLink}`);
        }

        Espo.Ui.notifyWait();

        this.getCreateActivityAttributes(scope, data, attributes => {
            const helper = new RecordModal();

            helper.showCreate(this, {
                entityType: scope,
                relate: link ? {
                    model: this.model,
                    link: foreignLink
                } : undefined,
                attributes:  attributes,
                afterSave: () => {
					logger.debug(`actionCreateActivity(data=${data}): helper → ${helper}`);
                    this.model.trigger(`update-related:${link}`);
                    this.model.trigger('after:relate');
					logger.info(`<<< Exiting actionCreateActivity(data=${data})`);
                },
            });
        });
    }

    getComposeEmailAttributes(scope, data, callback) {
		logger.info(`>>> Entering getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback})`);
        const attributes = {
            status: 'Draft',
            to: this.model.get('emailAddress'),
        };

		logger.debug(`getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback}): attributes.parentType → ${attributes.parentType}`);
		logger.debug(`getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback}): attributes.parentId → ${attributes.parentId}`);
        if (this.model.entityType === 'Contact') {
            if (this.getConfig().get('b2cMode')) {
                attributes.parentType = 'Contact';
                attributes.parentName = this.model.get('name');
                attributes.parentId = this.model.id;
            }
            else if (this.model.get('accountId')) {
                attributes.parentType = 'Account';
                attributes.parentId = this.model.get('accountId');
                attributes.parentName = this.model.get('accountName');
            }
        }
        else if (this.model.entityType === 'Lead') {
            attributes.parentType = 'Lead';
            attributes.parentId = this.model.id;
            attributes.parentName = this.model.get('name');
        }

        if (
            ['Contact', 'Lead', 'Account'].includes(this.model.entityType) &&
            this.model.get('emailAddress')
        ) {
            attributes.nameHash = {};
            attributes.nameHash[this.model.get('emailAddress')] = this.model.get('name');
        }

        if (scope) {
            if (!attributes.parentId) {
                if (this.checkParentTypeAvailability(scope, this.model.entityType)) {
                    attributes.parentType = this.model.entityType;
                    attributes.parentId = this.model.id;
                    attributes.parentName = this.model.get('name');
                }
            }
            else if (attributes.parentType && !this.checkParentTypeAvailability(scope, attributes.parentType)) {
                attributes.parentType = null;
                attributes.parentId = null;
                attributes.parentName = null;
            }
        }

        const emailKeepParentTeamsEntityList = this.getConfig().get('emailKeepParentTeamsEntityList') || [];

        if (
            attributes.parentType &&
            attributes.parentType === this.model.entityType &&
            emailKeepParentTeamsEntityList.includes(attributes.parentType) &&
            this.model.get('teamsIds') &&
            this.model.get('teamsIds').length
        ) {
            attributes.teamsIds = Espo.Utils.clone(this.model.get('teamsIds'));
            attributes.teamsNames = Espo.Utils.clone(this.model.get('teamsNames') || {});

            const defaultTeamId = this.getUser().get('defaultTeamId');

            if (defaultTeamId && !attributes.teamsIds.includes(defaultTeamId)) {
                attributes.teamsIds.push(defaultTeamId);
                attributes.teamsNames[defaultTeamId] = this.getUser().get('defaultTeamName');
            }

            attributes.teamsIds = attributes.teamsIds
                .filter(teamId => {
                    return this.getAcl().checkTeamAssignmentPermission(teamId);
                });
        }

        if (
            this.model.attributes.accountId &&
            this.model.getFieldType('account') === 'link' &&
            this.model.getLinkParam('account', 'entity') === 'Account'
        ) {
            attributes.accountId = this.model.attributes.accountId;
            attributes.accountName = this.model.attributes.accountName;
        }

        if (!attributes.to && this.isBasePlus()) {
            Espo.Ui.notifyWait();

            Espo.Ajax.getRequest(`Activities/${this.model.entityType}/${this.model.id}/composeEmailAddressList`)
                .then(/** Record[] */list => {
                    if (!list.length) {
                        callback.call(this, attributes);

                        return;
                    }

                    attributes.to = '';
                    attributes.nameHash = {};

                    list.forEach(item => {
                        attributes.to += item.emailAddress + ';';
                        attributes.nameHash[item.emailAddress] = item.name;
                    });

                    Espo.Ui.notify(false);

                    callback.call(this, attributes);
                });

            return;
        }

        callback.call(this, attributes);
		logger.info(`<<< Exiting getComposeEmailAttributes(scope=${scope},data=${data},callback=${callback})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionComposeEmail(data) {
		logger.info(`>>> Entering actionComposeEmail(data=${data})`);
        const scope = 'Email';

		logger.debug(`actionComposeEmail(data=${data}): scope → ${scope}`);
        let relate = null;

        if ('emails' in this.model.defs['links']) {
            relate = {
                model: this.model,
                link: this.model.defs['links']['emails'].foreign
            };
        }

        Espo.Ui.notifyWait();

        this.getComposeEmailAttributes(scope, data, attributes => {
            this.createView('quickCreate', 'views/modals/compose-email', {
                relate: relate,
                attributes: attributes,
            }, (view) => {
                view.render();
                view.notify(false);

                this.listenToOnce(view, 'after:save', () => {
                    this.model.trigger(`update-related:emails`);
                    this.model.trigger('after:relate');
                });
            });
        });
    }

    actionSetHeld(data) {
		logger.info(`>>> Entering actionSetHeld(data=${data})`);
        const id = data.id;

		logger.debug(`actionSetHeld(data=${data}): id → ${id}`);
        if (!id) {
            return;
        }

        const model = this.collection.get(id);
		logger.debug(`actionSetHeld(data=${data}): model → ${model}`);

        model.save({status: 'Held'}, {patch: true})
            .then(() => {
                this.model.trigger(`update-related:activities`);
            });
			logger.info(`<<< Exiting actionSetHeld(data=${data})`);
    }

    actionSetNotHeld(data) {
		logger.info(`>>> Entering actionSetNotHeld(data=${data})`);
        const id = data.id;

		logger.debug(`actionSetNotHeld(data=${data}): id → ${id}`);
        if (!id) {
            return;
        }

        const model = this.collection.get(id);
		logger.debug(`actionSetNotHeld(data=${data}): model → ${model}`);

        model.save({status: 'Not Held'}, {patch: true})
            .then(() => {
                this.model.trigger(`update-related:activities`);
            });
			logger.info(`<<< Exiting actionSetNotHeld(data=${data})`);
    }

    actionViewRelatedList(data) {
		logger.info(`>>> Entering actionViewRelatedList(data=${data})`);
        data.url = `Activities/${this.model.entityType}/${this.model.id}/${this.name}/list/${data.scope}`;

		logger.debug(`actionViewRelatedList(data=${data}): data.url → ${data.url}`);
        data.title = this.translate(this.defs.label) +
            ' @right ' + this.translate(data.scope, 'scopeNamesPlural');

        const viewOptions = /** @type {Record.<string, *>} */data.viewOptions || {};
		logger.debug(`actionViewRelatedList(data=${data}): viewOptions.massUnlinkDisabled → ${viewOptions.massUnlinkDisabled}`);
		logger.debug(`actionViewRelatedList(data=${data}): viewOptions.fullFormUrl → ${viewOptions.fullFormUrl}`);
		logger.debug(`actionViewRelatedList(data=${data}): viewOptions.createDisabled → ${viewOptions.createDisabled}`);

        const fullFormUrl = `#${this.model.entityType}/${this.name}/${this.model.id}/${data.scope}`;

        viewOptions.massUnlinkDisabled = true;
        viewOptions.fullFormUrl = fullFormUrl;
        viewOptions.createDisabled = true;

        data.viewOptions = viewOptions;
		logger.debug(`actionViewRelatedList(data=${data}): data.viewOptions → ${data.viewOptions}`);

        super.actionViewRelatedList(data);
		logger.info(`<<< Exiting actionViewRelatedList(data=${data})`);
    }

    /**
     * @protected
     * @return {boolean}
     */
    isBasePlus() {
		logger.info('>>> Entering isBasePlus()');
        const type = this.getMetadata().get(`scopes.${this.model.entityType}.type`);

		logger.debug(`isBasePlus(): type → ${type}`);
		logger.info('<<< Exiting isBasePlus()');
        return type === 'BasePlus';
    }
}

export default ActivitiesPanelView;
