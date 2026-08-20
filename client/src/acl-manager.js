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

/** @module acl-manager */

import Acl from 'acl';
import Utils from 'utils';
const logger = console;
import {View as BullView} from 'bullbone';

/**
 * An action.
 *
 * @typedef {'create'|'read'|'edit'|'delete'|'stream'} module:acl-manager~action
 */

/**
 * An access checking class for a specific scope.
 */
class AclManager {

    /** @protected */
    data = null
    fieldLevelList = ['yes', 'no']

    /**
     * @param {module:models/user} user A user.
     * @param {Object} implementationClassMap `acl` implementations.
     * @param {boolean} aclAllowDeleteCreated Allow a user to delete records they created regardless a
     *   role access level.
     */
    constructor(user, implementationClassMap, aclAllowDeleteCreated) {
		logger.debug(`>>> Entering constructor(user=${user},implementationClassMap=${implementationClassMap},aclAllowDeleteCreated=${aclAllowDeleteCreated})`);
        this.setEmpty();

        /** @protected */
        this.user = user || null;
        this.implementationClassMap = implementationClassMap || {};
		logger.debug(`constructor(user=${user},implementationClassMap=${implementationClassMap},aclAllowDeleteCreated=${aclAllowDeleteCreated}): user → ${user}`);
		logger.debug(`constructor(user=${user},implementationClassMap=${implementationClassMap},aclAllowDeleteCreated=${aclAllowDeleteCreated}): implementationClassMap → ${implementationClassMap}`);
        this.aclAllowDeleteCreated = aclAllowDeleteCreated;
		logger.debug(`constructor(user=${user},implementationClassMap=${implementationClassMap},aclAllowDeleteCreated=${aclAllowDeleteCreated}): this.aclAllowDeleteCreated → ${this.aclAllowDeleteCreated}`);
		logger.debug(`<<< Exiting constructor(user=${user},implementationClassMap=${implementationClassMap},aclAllowDeleteCreated=${aclAllowDeleteCreated})`);
    }

    /**
     * @protected
     */
    setEmpty() {
		logger.debug('>>> Entering setEmpty()');
        this.data = {
            table: {},
            fieldTable:  {},
            fieldTableQuickAccess: {},
        };

		logger.debug(`setEmpty(): this.data → ${this.data}`);
        this.implementationHash = {};
        this.forbiddenFieldsCache = {};
		logger.debug(`setEmpty(): this.implementationHash → ${this.implementationHash}`);
        this.implementationClassMap = {};
        this.forbiddenAttributesCache = {};
		logger.debug(`setEmpty(): implementationClassMap → ${implementationClassMap}`);
		logger.debug(`setEmpty(): this.forbiddenAttributesCache → ${this.forbiddenAttributesCache}`);
		logger.debug('<<< Exiting setEmpty()');
    }

    /**
     * Get an `acl` implementation.
     *
     * @protected
     * @param {string} scope A scope.
     * @returns {module:acl}
     */
    getImplementation(scope) {
		logger.debug(`>>> Entering getImplementation(scope=${scope})`);
        if (!(scope in this.implementationHash)) {
            let implementationClass = Acl;

            if (scope in this.implementationClassMap) {
                implementationClass = this.implementationClassMap[scope];
            }

            const forbiddenFieldList = this.getScopeForbiddenFieldList(scope);
			logger.debug(`getImplementation(scope=${scope}): forbiddenFieldList → ${forbiddenFieldList}`);

            const params = {
                aclAllowDeleteCreated: this.aclAllowDeleteCreated,
                teamsFieldIsForbidden: forbiddenFieldList.includes('teams'),
                forbiddenFieldList: forbiddenFieldList,
            };

            this.implementationHash[scope] = new implementationClass(this.getUser(), scope, params, this);
        }

		logger.debug(`<<< Exiting getImplementation(scope=${scope})`);
        return this.implementationHash[scope];
    }

    /**
     * @return {import('models/user').default}
     * @protected
     */
    getUser() {
		logger.debug('>>> Entering getUser()');
		logger.debug('<<< Exiting getUser()');
        return this.user;
    }

    /**
     * @internal
     */
    set(data) {
		logger.debug(`>>> Entering set(data=${data})`);
        data = data || {};

        this.data = data;
        this.data.table = this.data.table || {};
        this.data.fieldTable = this.data.fieldTable || {};
		logger.debug(`set(data=${data}): data → ${data}`);
        this.data.attributeTable = this.data.attributeTable || {};
		logger.debug(`<<< Exiting set(data=${data})`);
    }

    /**
     * @deprecated Use `getPermissionLevel`.
     *
     * @returns {string|null}
     */
    get(name) {
		logger.debug(`>>> Entering get(name=${name})`);
		logger.debug(`<<< Exiting get(name=${name})`);
        return this.data[name] || null;
    }

    /**
     * Get a permission level.
     *
     * @param {string} permission A permission name.
     * @returns {'yes'|'all'|'team'|'no'}
     */
    getPermissionLevel(permission) {
		logger.debug(`>>> Entering getPermissionLevel(permission=${permission})`);
        let permissionKey = permission;

		logger.debug(`getPermissionLevel(permission=${permission}): permissionKey → ${permissionKey}`);
        if (permission.slice(-10) !== 'Permission') {
            permissionKey = permission + 'Permission';
        }

		logger.debug(`<<< Exiting getPermissionLevel(permission=${permission})`);
        return this.data[permissionKey] || 'no';
    }

    /**
     * Get access level to a scope action.
     *
     * @param {string} scope A scope.
     * @param {module:acl-manager~action} action An action.
     * @returns {'yes'|'all'|'team'|'own'|'no'|null}
     */
    getLevel(scope, action) {
		logger.debug(`>>> Entering getLevel(scope=${scope},action=${action})`);
        if (!(scope in this.data.table)) {
            return null;
        }

        const scopeItem = this.data.table[scope];

        if (
            typeof scopeItem !== 'object' ||
            !(action in scopeItem)
        ) {
		logger.debug(`<<< Exiting getLevel(scope=${scope},action=${action})`);
            return null;
        }

        return scopeItem[action];
    }

    /**
     * Clear access data.
     *
     * @internal
     */
    clear() {
		logger.debug('>>> Entering clear()');
        this.setEmpty();
		logger.debug('<<< Exiting clear()');
    }

    /**
     * Check whether a scope has ACL.
     *
     * @param {string} scope A scope.
     * @returns {boolean}
     */
    checkScopeHasAcl(scope) {
		logger.debug(`>>> Entering checkScopeHasAcl(scope=${scope})`);
        const data = (this.data.table || {})[scope];

		logger.debug(`checkScopeHasAcl(scope=${scope}): data → ${data}`);
        if (typeof data === 'undefined') {
		logger.debug(`<<< Exiting checkScopeHasAcl(scope=${scope})`);
            return false;
        }

        return true;
    }

    /**
     * Check access to a scope.
     *
     * @param {string} scope A scope.
     * @param {module:acl-manager~action|null} [action=null] An action.
     * @param {boolean} [precise=false] Deprecated. Not used.
     * @returns {boolean} True if access allowed.
     */
    checkScope(scope, action, precise) {
		logger.debug(`>>> Entering checkScope(scope=${scope},action=${action},precise=${precise})`);
        let data = (this.data.table || {})[scope];

		logger.debug(`checkScope(scope=${scope},action=${action},precise=${precise}): data → ${data}`);
        if (typeof data === 'undefined') {
            data = null;
        }

		logger.debug(`<<< Exiting checkScope(scope=${scope},action=${action},precise=${precise})`);
        return this.getImplementation(scope).checkScope(data, action, precise);
    }

    /**
     * Check access to a model.
     *
     * @param {module:model} model A model.
     * @param {module:acl-manager~action|null} [action=null] An action.
     * @param {boolean} [precise=false] To return `null` if not enough data is set in a model.
     *   E.g. the `teams` field is not yet loaded.
     * @returns {boolean|null} True if access allowed, null if not enough data to determine.
     */
    checkModel(model, action, precise) {
		logger.debug(`>>> Entering checkModel(model=${model},action=${action},precise=${precise})`);
        const scope = model.entityType;

        // todo move this to custom acl
        if (action === 'edit') {
            if (!model.isEditable()) {
                return false;
            }
        }

        if (action === 'delete') {
            if (!model.isRemovable()) {
                return false;
            }
        }

        let data = (this.data.table || {})[scope];
		logger.debug(`checkModel(model=${model},action=${action},precise=${precise}): data → ${data}`);

        if (typeof data === 'undefined') {
            data = null;
        }

        const impl = this.getImplementation(scope);
		logger.debug(`checkModel(model=${model},action=${action},precise=${precise}): impl → ${impl}`);

        if (action) {
            const methodName = 'checkModel' + Utils.upperCaseFirst(action);
			logger.debug(`checkModel(model=${model},action=${action},precise=${precise}): methodName → ${methodName}`);

            if (methodName in impl) {
                return impl[methodName](model, data, precise);
            }
        }

		logger.debug(`<<< Exiting checkModel(model=${model},action=${action},precise=${precise})`);
        return impl.checkModel(model, data, action, precise);
    }

    /**
     * Check access to a scope or a model.
     *
     * @param {string|module:model} subject What to check. A scope or a model.
     * @param {module:acl-manager~action|null} [action=null] An action.
     * @param {boolean} [precise=false]  To return `null` if not enough data is set in a model.
     *   E.g. the `teams` field is not yet loaded.
     * @returns {boolean|null} True if access allowed, null if not enough data to determine.
     */
    check(subject, action, precise) {
        if (typeof subject === 'string') {
            return this.checkScope(subject, action, precise);
        }

        if (!subject) {
            throw new Error("No model.");
        }

        return this.checkModel(subject, action, precise);
    }

    /**
     * Check if a user is owner to a model.
     *
     * @param {module:model} model A model.
     * @returns {boolean|null} True if owner, null if not clear.
     */
    checkIsOwner(model) {
		logger.debug(`>>> Entering checkIsOwner(model=${model})`);
		logger.debug(`<<< Exiting checkIsOwner(model=${model})`);
        return this.getImplementation(model.entityType).checkIsOwner(model);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Check if a user in a team of a model.
     *
     * @param {module:model} model A model.
     * @returns {boolean|null} True if in a team, null if not clear.
     */
    checkInTeam(model) {
		logger.debug(`>>> Entering checkInTeam(model=${model})`);
		logger.debug(`<<< Exiting checkInTeam(model=${model})`);
        return this.getImplementation(model.entityType).checkInTeam(model);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Check if a record is shared with the user.
     *
     * @param {module:model} model A model.
     * @returns {boolean|null} True if shared, null if not clear.
     */
    checkIsShared(model) {
		logger.debug(`>>> Entering checkIsShared(model=${model})`);
		logger.debug(`<<< Exiting checkIsShared(model=${model})`);
        return this.getImplementation(model.entityType).checkIsShared(model);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Check an assignment permission to a user.
     *
     * @param {module:models/user} user A user.
     * @returns {boolean} True if access allowed.
     */
    checkAssignmentPermission(user) {
		logger.debug(`>>> Entering checkAssignmentPermission(user=${user})`);
		logger.debug(`<<< Exiting checkAssignmentPermission(user=${user})`);
        return this.checkPermission('assignmentPermission', user);
    }

    /**
     * Check a user permission to a user.
     *
     * @param {module:models/user} user A user.
     * @returns {boolean} True if access allowed.
     */
    checkUserPermission(user) {
		logger.debug(`>>> Entering checkUserPermission(user=${user})`);
		logger.debug(`<<< Exiting checkUserPermission(user=${user})`);
        return this.checkPermission('userPermission', user);
    }

    /**
     * Check a specific permission to a user.
     *
     * @param {string} permission A permission name.
     * @param {module:models/user} user A user.
     * @returns {boolean|null} True if access allowed. Null if not enough data loaded to know for sure.
     */
    checkPermission(permission, user) {
		logger.debug(`>>> Entering checkPermission(permission=${permission},user=${user})`);
        if (this.getUser().isAdmin()) {
            return true;
        }

        const level = this.getPermissionLevel(permission);
		logger.debug(`checkPermission(permission=${permission},user=${user}): level → ${level}`);

        if (level === 'no') {
            if (user.id === this.getUser().id) {
                return true;
            }

            return false;
        }

        if (level === 'team') {
            if (!user.has('teamsIds')) {
                return null;
            }

            let result = false;
			logger.debug(`checkPermission(permission=${permission},user=${user}): result → ${result}`);

            const teamsIds = user.get('teamsIds') || [];
			logger.debug(`checkPermission(permission=${permission},user=${user}): teamsIds → ${teamsIds}`);

            teamsIds.forEach(id => {
                if ((this.getUser().get('teamsIds') || []).includes(id)) {
                    result = true;
                }
            });

            return result;
        }

        if (level === 'all') {
            return true;
        }

        if (level === 'yes') {
		logger.debug(`<<< Exiting checkPermission(permission=${permission},user=${user})`);
            return true;
        }

        return false;
    }

    /**
     * Get a list of forbidden fields for an entity type.
     *
     * @param {string} scope An entity type.
     * @param {'read'|'edit'} [action='read'] An action.
     * @param {'yes'|'no'} [thresholdLevel='no'] A threshold level.
     * @returns {string[]} A forbidden field list.
     */
    getScopeForbiddenFieldList(scope, action, thresholdLevel) {
		logger.debug(`>>> Entering getScopeForbiddenFieldList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel})`);
        action = action || 'read';
        thresholdLevel = thresholdLevel || 'no';
		logger.debug(`getScopeForbiddenFieldList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): action → ${action}`);
		logger.debug(`getScopeForbiddenFieldList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): thresholdLevel → ${thresholdLevel}`);

        const key = scope + '_' + action + '_' + thresholdLevel;
		logger.warn(`getScopeForbiddenFieldList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): key → ${key}`);

        if (key in this.forbiddenFieldsCache) {
            return Utils.clone(this.forbiddenFieldsCache[key]);
        }

        const levelList = this.fieldLevelList.slice(this.fieldLevelList.indexOf(thresholdLevel));
		logger.debug(`getScopeForbiddenFieldList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): levelList → ${levelList}`);

        const fieldTableQuickAccess = this.data.fieldTableQuickAccess || {};
        const scopeData = fieldTableQuickAccess[scope] || {};
        const fieldsData = scopeData.fields || {};
        const actionData = fieldsData[action] || {};

        const fieldList = [];

        levelList.forEach(level => {
            const list = actionData[level] || [];

            list.forEach(field => {
                if (fieldList.includes(field)) {
                    return;
                }

                fieldList.push(field);
            });
        });

        this.forbiddenFieldsCache[key] = fieldList;

		logger.debug(`<<< Exiting getScopeForbiddenFieldList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel})`);
        return Utils.clone(fieldList);
    }

    /**
     * Get a list of forbidden attributes for an entity type.
     *
     * @param {string} scope An entity type.
     * @param {'read'|'edit'} [action='read'] An action.
     * @param {'yes'|'no'} [thresholdLevel='no'] A threshold level.
     * @returns {string[]} A forbidden attribute list.
     */
    getScopeForbiddenAttributeList(scope, action, thresholdLevel) {
		logger.debug(`>>> Entering getScopeForbiddenAttributeList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel})`);
        action = action || 'read';
        thresholdLevel = thresholdLevel || 'no';
		logger.debug(`getScopeForbiddenAttributeList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): action → ${action}`);
		logger.debug(`getScopeForbiddenAttributeList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): thresholdLevel → ${thresholdLevel}`);

        const key = scope + '_' + action + '_' + thresholdLevel;
		logger.warn(`getScopeForbiddenAttributeList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): key → ${key}`);

        if (key in this.forbiddenAttributesCache) {
            return Utils.clone(this.forbiddenAttributesCache[key]);
        }

        const levelList = this.fieldLevelList.slice(this.fieldLevelList.indexOf(thresholdLevel));
		logger.debug(`getScopeForbiddenAttributeList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel}): levelList → ${levelList}`);

        const fieldTableQuickAccess = this.data.fieldTableQuickAccess || {};
        const scopeData = fieldTableQuickAccess[scope] || {};

        const attributesData = scopeData.attributes || {};
        const actionData = attributesData[action] || {};

        const attributeList = [];

        levelList.forEach(level => {
            const list = actionData[level] || [];

            list.forEach(attribute => {
                if (attributeList.includes(attribute)) {
                    return;
                }

                attributeList.push(attribute);
            });
        });

        this.forbiddenAttributesCache[key] = attributeList;

		logger.debug(`<<< Exiting getScopeForbiddenAttributeList(scope=${scope},action=${action},thresholdLevel=${thresholdLevel})`);
        return Utils.clone(attributeList);
    }

    /**
     * Check an assignment permission to a team.
     *
     * @param {string} teamId A team ID.
     * @returns {boolean} True if access allowed.
     */
    checkTeamAssignmentPermission(teamId) {
		logger.debug(`>>> Entering checkTeamAssignmentPermission(teamId=${teamId})`);
        if (this.getPermissionLevel('assignmentPermission') === 'all') {
		logger.debug(`<<< Exiting checkTeamAssignmentPermission(teamId=${teamId})`);
            return true;
        }

        return this.getUser().getLinkMultipleIdList('teams').includes(teamId);
    }

    /**
     * Check access to a field.
     * @param {string} scope An entity type.
     * @param {string} field A field.
     * @param {'read'|'edit'} [action='read'] An action.
     * @returns {boolean} True if access allowed.
     */
    checkField(scope, field, action) {
        return !this.getScopeForbiddenFieldList(scope, action).includes(field);
    }
}

AclManager.extend = BullView.extend;

export default AclManager;
