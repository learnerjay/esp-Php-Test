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

/** @module acl-portal */

import Acl from 'acl';
import {inject} from 'di';
import Metadata from 'metadata';
const logger = console;

/**
 * Internal class for portal access checking. Can be extended to customize access checking
 * for a specific scope.
 */
class AclPortal extends Acl {

    /**
     * @private
     * @type {Metadata}
     */
    @inject(Metadata)
    metadata

    /** @inheritDoc */
    checkScope(data, action, precise, entityAccessData) {
		logger.debug(`>>> Entering checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData})`);
        entityAccessData = entityAccessData || {};

        const inAccount = entityAccessData.inAccount;
        const isOwnContact = entityAccessData.isOwnContact;
        const isOwner = entityAccessData.isOwner;

        if (this.getUser().isAdmin()) {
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

        if (typeof isOwner === 'undefined') {
            return true;
        }

        if (isOwner && (value === 'own' || value === 'account' || value === 'contact')) {
            return true;
        }

        let result = false;
		logger.debug(`checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData}): result → ${result}`);

        if (value === 'account') {
            if (inAccount === null) {
                if (!precise) {
                    return true;
                }

                result = null;
            } else if (inAccount) {
                return true;
            }

            if (isOwnContact === null) {
                if (!precise) {
                    return true;
                }

                result = null;
            } else if (isOwnContact) {
                return true;
            }
        }

        if (value === 'contact') {
            if (isOwnContact === null) {
                if (!precise) {
                    return true;
                }

                result = null;
            } else if (isOwnContact) {
                return true;
            }
        }

        if (isOwner === null) {
            if (!precise) {
                return true;
            }

            result = null;
        }

		logger.debug(`<<< Exiting checkScope(data=${data},action=${action},precise=${precise},entityAccessData=${entityAccessData})`);
        return result;
    }

    /** @inheritDoc */
    checkModel(model, data, action, precise) {
		logger.debug(`>>> Entering checkModel(model=${model},data=${data},action=${action},precise=${precise})`);
        if (this.getUser().isAdmin()) {
            return true;
        }

        const entityAccessData = {
            isOwner: this.checkIsOwner(model),
            inAccount: this.checkInAccount(model),
            isOwnContact: this.checkIsOwnContact(model),
        };

		logger.debug(`<<< Exiting checkModel(model=${model},data=${data},action=${action},precise=${precise})`);
        return this.checkScope(data, action, precise, entityAccessData);
    }

    /** @inheritDoc */
    checkIsOwner(model) {
		logger.debug(`>>> Entering checkIsOwner(model=${model})`);
        if (
            model.hasField('createdBy') &&
            this.getUser().id === model.get('createdById')
        ) {
		logger.debug(`<<< Exiting checkIsOwner(model=${model})`);
            return true;
        }

        return false;
    }

    /**
     * Check if a user in an account of a model.
     *
     * @param {import('model').default} model A model.
     * @returns {boolean|null} True if in an account, null if not clear.
     */
    checkInAccount(model) {
		logger.debug(`>>> Entering checkInAccount(model=${model})`);
        const accountsIds = this.getUser().getLinkMultipleIdList('accounts');

		logger.debug(`checkInAccount(model=${model}): accountsIds → ${accountsIds}`);
        if (!accountsIds.length) {
            return false;
        }

        const link = this.metadata.get(`aclDefs.${model.entityType}.accountLink`);
		logger.debug(`checkInAccount(model=${model}): link → ${link}`);

        if (link) {
            const linkType = model.getLinkType(link);
			logger.debug(`checkInAccount(model=${model}): linkType → ${linkType}`);

            if (linkType === 'belongsTo' || linkType === 'hasOne') {
                const idAttribute = link + 'Id';

                if (!model.has(idAttribute)) {
                    return null;
                }

                const id = model.get(idAttribute);

                if (!id) {
                    return false;
                }

                return accountsIds.includes(id);
            }

            if (linkType === 'belongsToParent') {
                const idAttribute = link + 'Id';
				logger.debug(`checkInAccount(model=${model}): idAttribute → ${idAttribute}`);
                const typeAttribute = link + 'Type';
				logger.debug(`checkInAccount(model=${model}): typeAttribute → ${typeAttribute}`);

                if (!model.has(idAttribute) || !model.has(typeAttribute)) {
                    return null;
                }

                const id = model.get(idAttribute);
				logger.debug(`checkInAccount(model=${model}): id → ${id}`);

                if (model.get(typeAttribute) !== 'Account' || !id) {
                    return false;
                }

                return accountsIds.includes(id);
            }

            if (linkType === 'hasMany') {
                if (!model.hasField(link) || model.getFieldType(link) !== 'linkMultiple') {
                    return true;
                }

                if (!model.has(link + 'Ids')) {
                    return null;
                }

                const ids = model.getLinkMultipleIdList(link);
				logger.debug(`checkInAccount(model=${model}): ids → ${ids}`);

                for (const id of ids) {
                    if (accountsIds.includes(id)) {
                        return true;
                    }
                }

                return false;
            }

            return false;
        }

        if (
            model.hasField('account') &&
            model.get('accountId') &&
            accountsIds.includes(model.get('accountId'))
        ) {
            return true;
        }

        let result = false;
		logger.debug(`checkInAccount(model=${model}): result → ${result}`);

        if (model.hasField('accounts') && model.hasLink('accounts')) {
            if (!model.has('accountsIds')) {
                result = null;
            }

            (model.getLinkMultipleIdList('accounts')).forEach(id => {
                if (accountsIds.includes(id)) {
                    result = true;
                }
            });
        }

        if (
            model.hasField('parent') &&
            model.hasLink('parent') &&
            model.get('parentType') === 'Account' &&
            accountsIds.includes(model.get('parentId'))
        ) {
            return true;
        }

        if (result === false) {
            if (!model.hasField('accounts') && model.hasLink('accounts')) {
                return true;
            }
        }

		logger.debug(`<<< Exiting checkInAccount(model=${model})`);
        return result;
    }

    /**
     * Check if a user is a contact-owner to a model.
     *
     * @param {module:model} model A model.
     * @returns {boolean|null} True if in a contact-owner, null if not clear.
     */
    checkIsOwnContact(model) {
		logger.debug(`>>> Entering checkIsOwnContact(model=${model})`);
        const contactId = this.getUser().get('contactId');

		logger.debug(`checkIsOwnContact(model=${model}): contactId → ${contactId}`);
        if (!contactId) {
            return false;
        }

        const link = this.metadata.get(`aclDefs.${model.entityType}.contactLink`);
		logger.debug(`checkIsOwnContact(model=${model}): link → ${link}`);

        if (link) {
            const linkType = model.getLinkType(link);
			logger.debug(`checkIsOwnContact(model=${model}): linkType → ${linkType}`);

            if (linkType === 'belongsTo' || linkType === 'hasOne') {
                const idAttribute = link + 'Id';

                if (!model.has(idAttribute)) {
                    return null;
                }

                return model.get(idAttribute) === contactId;
            }

            if (linkType === 'belongsToParent') {
                const idAttribute = link + 'Id';
				logger.debug(`checkIsOwnContact(model=${model}): idAttribute → ${idAttribute}`);
                const typeAttribute = link + 'Type';
				logger.debug(`checkIsOwnContact(model=${model}): typeAttribute → ${typeAttribute}`);

                if (!model.has(idAttribute) || !model.has(typeAttribute)) {
                    return null;
                }

                if (model.get(typeAttribute) !== 'Contact') {
                    return false;
                }

                return model.get(idAttribute) === contactId;
            }

            if (linkType === 'hasMany') {
                if (!model.hasField(link) || model.getFieldType(link) !== 'linkMultiple') {
                    return true;
                }

                if (!model.has(link + 'Ids')) {
                    return null;
                }

                const ids = model.getLinkMultipleIdList(link);
				logger.debug(`checkIsOwnContact(model=${model}): ids → ${ids}`);

                return ids.includes(contactId);
            }

            return false;
        }

        if (model.hasField('contact')) {
            if (model.get('contactId')) {
                if (contactId === model.get('contactId')) {
                    return true;
                }
            }
        }

        let result = false;
		logger.debug(`checkIsOwnContact(model=${model}): result → ${result}`);

        if (model.hasField('contacts') && model.hasLink('contacts')) {
            if (!model.has('contactsIds')) {
                result = null;
            }

            (model.getLinkMultipleIdList('contacts')).forEach(id => {
                if (contactId === id) {
                    result = true;
                }
            });
        }

        if (model.hasField('parent') && model.hasLink('parent')) {
            if (model.get('parentType') === 'Contact' && model.get('parentId') === contactId) {
                return true;
            }
        }

        if (result === false) {
            if (!model.hasField('contacts') && model.hasLink('contacts')) {
                return true;
            }
        }

		logger.debug(`<<< Exiting checkIsOwnContact(model=${model})`);
        return result;
    }
}

export default AclPortal;
