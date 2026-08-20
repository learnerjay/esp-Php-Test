const logger = console;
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

/** @module acl */

import {View as BullView} from 'bullbone';

/**
 * Internal class for access checking. Can be extended to customize access checking
 * for a specific scope.
 */
class Acl {

    /**
     * @param {module:models/user} user A user.
     * @param {string} scope A scope.
     * @param {Object} params Parameters.
     * @param {import('acl-manager').default} aclManager
     */
    constructor(user, scope, params, aclManager) {
		logger.debug(`>>> Entering constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager})`);
        /**
         * A user.
         *
         * @type {module:models/user|null}
         * @protected
         */
        this.user = user || null;
        this.scope = scope;
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): user → ${user}`);
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): this.user → ${this.user}`);
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): scope → ${scope}`);
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): this.scope → ${this.scope}`);

        params = params || {};

        this.aclAllowDeleteCreated = params.aclAllowDeleteCreated;
        this.teamsFieldIsForbidden = params.teamsFieldIsForbidden;
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): this.aclAllowDeleteCreated → ${this.aclAllowDeleteCreated}`);

        /**
         * @type {string[]}
         */
        this.forbiddenFieldList = params.forbiddenFieldList || [];
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): this.teamsFieldIsForbidden → ${this.teamsFieldIsForbidden}`);
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): this.forbiddenFieldList → ${this.forbiddenFieldList}`);

        /**
         * @protected
         * @type {boolean}
         */
        this.collaboratorsFieldIsForbidden = this.forbiddenFieldList.includes('collaborators');

        /**
         * @type {import('acl-manager').default}
         * @private
         */
        this._aclManager = aclManager;
		logger.debug(`constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager}): this._aclManager → ${this._aclManager}`);
		logger.debug(`<<< Exiting constructor(user=${user},scope=${scope},params=${params},aclManager=${aclManager})`);
    }

    /**
     * Get a user.
     *
     * @returns {module:models/user}
     * @protected
     */
    getUser() {
		logger.debug('>>> Entering getUser()');
		logger.debug('<<< Exiting getUser()');
        return this.user;
    }

    /**
     * Check access to a scope.
     *
     * @param {string|boolean|Object.<string, string>} data Access data.
     * @param {module:acl-manager~action|null} [action=null] An action.
     * @param {boolean} [precise=false] To return `null` if `inTeam == null`.
     * @param {Record.<string, boolean|null>|null} [entityAccessData=null] Entity access data. `inTeam`, `isOwner`.
     * @returns {boolean|null} True if access allowed.
     */
    checkScope(data, action, precise, entityAccessData) {
		logger.debug(`>>> Entering checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData})`);
        entityAccessData = entityAccessData || {};

        const inTeam = entityAccessData.inTeam;
        const isOwner = entityAccessData.isOwner;
        const isShared = entityAccessData.isShared;

        if (this.getUser().isAdmin()) {
            if (data === false) {
                return false;
            }

            return true;
        }

        if (data === false) {
            return false;
        }

        if (data === true) {
            return true;
        }

        if (typeof data === 'string') {
            return true;
        }

        if (data === null) {
            return false;
        }

        action = action || null;

        if (action === null) {
            return true;
        }

        if (!(action in data)) {
            return false;
        }

        const value = data[action];

        if (value === 'all') {
            return true;
        }

        if (value === 'yes') {
            return true;
        }

        if (value === 'no') {
            return false;
        }

        if (isOwner === undefined) {
            return true;
        }

        if (isOwner) {
            if (value === 'own' || value === 'team') {
                return true;
            }
        }

        if (isShared) {
            return true;
        }

        if (inTeam) {
            if (value === 'team') {
                return true;
            }
        }

        let result = false;
		logger.debug(`checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData}): result → ${result}`);

        if (value === 'team') {
            if (inTeam === null && precise) {
                result = null;
            }
        }

        if (isOwner === null && precise) {
            result = null;
        }

        if (isShared === null) {
            result = null;
        }

		logger.debug(`<<< Exiting checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData})`);
        return result;
    }

    /**
     * Check access to model (entity).
     *
     * @param {module:model} model A model.
     * @param {Object.<string, string>|string|null} data Access data.
     * @param {module:acl-manager~action|null} [action=null] Action to check.
     * @param {boolean} [precise=false] To return `null` if not enough data is set in a model.
     *   E.g. the `teams` field is not yet loaded.
     * @returns {boolean|null} True if access allowed, null if not enough data to determine.
     */
    checkModel(model, data, action, precise) {
		logger.debug(`>>> Entering checkModel(model=${model},data=${data},action=${action},precise=${precise})`);
        if (this.getUser().isAdmin()) {
            return true;
        }

        let isShared = false;
		logger.debug(`checkModel(model=${model},data=${data},action=${action},precise=${precise}): isShared → ${isShared}`);

        if (action === 'read' || action === 'stream') {
            isShared = this.checkIsShared(model);
        }

        const entityAccessData = {
            isOwner: this.checkIsOwner(model),
            inTeam: this.checkInTeam(model),
            isShared: isShared,
        };

		logger.debug(`<<< Exiting checkModel(model=${model},data=${data},action=${action},precise=${precise})`);
        return this.checkScope(data, action, precise, entityAccessData);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * Check `delete` access to model.
     *
     * @param {module:model} model A model.
     * @param {Object.<string, string>|string|null} data Access data.
     * @param {boolean} [precise=false] To return `null` if not enough data is set in a model.
     *   E.g. the `teams` field is not yet loaded.
     * @returns {boolean} True if access allowed.
     */
    checkModelDelete(model, data, precise) {
		logger.debug(`>>> Entering checkModelDelete(model=${model},data=${data},precise=${precise})`);
        const result = this.checkModel(model, data, 'delete', precise);

		logger.debug(`checkModelDelete(model=${model},data=${data},precise=${precise}): result → ${result}`);
        if (result) {
            return true;
        }

        if (data === false) {
            return false;
        }

        const d = data || {};

        if (d.read === 'no') {
            return false;
        }

        if (
            model.has('createdById') &&
            model.get('createdById') === this.getUser().id &&
            this.aclAllowDeleteCreated
        ) {
            if (!model.has('assignedUserId')) {
                return true;
            }

            if (!model.get('assignedUserId')) {
                return true;
            }

            if (model.get('assignedUserId') === this.getUser().id) {
                return true;
            }
        }

		logger.debug(`<<< Exiting checkModelDelete(model=${model},data=${data},precise=${precise})`);
        return result;
    }

    /**
     * Check if a user is owner to a model.
     *
     * @param {module:model} model A model.
     * @returns {boolean|null} True if owner. Null if not clear.
     */
    checkIsOwner(model) {
		logger.debug(`>>> Entering checkIsOwner(model=${model})`);
        let result = false;

		logger.debug(`checkIsOwner(model=${model}): result → ${result}`);
        if (model.hasField('assignedUser')) {
            if (this.getUser().id === model.get('assignedUserId')) {
                return true;
            }

            if (!model.has('assignedUserId')) {
                result = null;
            }
        }
        else if (model.hasField('createdBy')) {
            if (this.getUser().id === model.get('createdById')) {
                return true;
            }

            if (!model.has('createdById')) {
                result = null;
            }
        }

        if (model.hasField('assignedUsers')) {
            if (!model.has('assignedUsersIds')) {
                return null;
            }

            if ((model.get('assignedUsersIds') || []).includes(this.getUser().id)) {
                return true;
            }

            result = false;
        }

		logger.debug(`<<< Exiting checkIsOwner(model=${model})`);
        return result;
    }

    /**
     * Check if a user in a team of a model.
     *
     * @param {module:model} model A model.
     * @returns {boolean|null} True if in a team. Null if not enough data to determine.
     */
    checkInTeam(model) {
		logger.debug(`>>> Entering checkInTeam(model=${model})`);
        const userTeamIdList = this.getUser().getTeamIdList();

		logger.debug(`checkInTeam(model=${model}): userTeamIdList → ${userTeamIdList}`);
        if (!model.has('teamsIds')) {
            if (this.teamsFieldIsForbidden) {
                return true;
            }

            if (!model.hasField('teams')) {
                return false;
            }

            return null;
        }

        const teamIdList = model.getTeamIdList();
		logger.debug(`checkInTeam(model=${model}): teamIdList → ${teamIdList}`);

        let inTeam = false;

        userTeamIdList.forEach(id => {
            if (teamIdList.includes(id)) {
                inTeam = true;
            }
        });

		logger.debug(`<<< Exiting checkInTeam(model=${model})`);
        return inTeam;
    }

    /**
     * Check if a record is shared with the user.
     *
     * @param {module:model} model A model.
     * @returns {boolean|null} True if shared. Null if not enough data to determine.
     */
    checkIsShared(model) {
		logger.debug(`>>> Entering checkIsShared(model=${model})`);
        if (!model.has('collaboratorsIds')) {
            if (this.collaboratorsFieldIsForbidden) {
                return true;
            }

            if (!model.hasField('collaborators')) {
                return false;
            }

            return null;
        }

        const collaboratorsIds = model.getLinkMultipleIdList('collaborators');
		logger.debug(`checkIsShared(model=${model}): collaboratorsIds → ${collaboratorsIds}`);

		logger.debug(`<<< Exiting checkIsShared(model=${model})`);
        return collaboratorsIds.includes(this.user.id);
    }

    /**
     * Get a permission level.
     *
     * @protected
     * @param {string} permission A permission name.
     * @returns {'yes'|'all'|'team'|'no'}
     */
    getPermissionLevel(permission) {
		logger.debug(`>>> Entering getPermissionLevel(permission=${permission})`);
		logger.debug(`<<< Exiting getPermissionLevel(permission=${permission})`);
        return this._aclManager.getPermissionLevel(permission);
    }
}

Acl.extend = BullView.extend;

export default Acl;
