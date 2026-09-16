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

/** @module views/notification/items/base */

import View from 'view';
const logger = console;

class BaseNotificationItemView extends View {

    /** @type {string} */
    messageName
    /** @type {string} */
    messageTemplate
    messageData = null
    isSystemAvatar = false

    data() {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
        return {
            avatar: this.getAvatarHtml(),
        };
    }

    init() {
		logger.info('>>> Entering init()');
        this.createField('createdAt', null, null, 'views/fields/datetime-short');

        this.messageData = {};
		logger.debug(`init(): this.messageData → ${this.messageData}`);
    }

    createField(name, type, params, view) {
		logger.info(`>>> Entering createField(name=${name},type=${type},params=${params},view=${view})`);
        type = type || this.model.getFieldType(name) || 'base';

        this.createView(name, view || this.getFieldManager().getViewName(type), {
            model: this.model,
            defs: {
                name: name,
                params: params || {}
            },
            selector: '.cell-' + name,
            mode: 'list',
        });
		logger.info(`<<< Exiting createField(name=${name},type=${type},params=${params},view=${view})`);
    }

    createMessage() {
		logger.info('>>> Entering createMessage()');
        const parentType = this.model.get('relatedParentType') || null;

		logger.debug(`createMessage(): parentType → ${parentType}`);
        if (!this.messageTemplate && this.messageName) {
            this.messageTemplate = this.translate(this.messageName, 'notificationMessages', parentType) || '';
        }

        if (
            this.messageTemplate.indexOf('{entityType}') === 0 &&
            typeof this.messageData.entityType === 'string'
        ) {
            this.messageData.entityTypeUcFirst = Espo.Utils.upperCaseFirst(this.messageData.entityType);

            this.messageTemplate = this.messageTemplate.replace('{entityType}', '{entityTypeUcFirst}');
			logger.info('<<< Exiting createMessage()');
        }

        this.createView('message', 'views/stream/message', {
            messageTemplate: this.messageTemplate,
            selector: '.message',
            model: this.model,
            messageData: this.messageData,
        });
    }

    getAvatarHtml() {
		logger.info('>>> Entering getAvatarHtml()');
        let id = this.userId;

		logger.debug(`getAvatarHtml(): id → ${id}`);
        if (this.isSystemAvatar || !id) {
            id = this.getHelper().getAppParam('systemUserId');
        }

		logger.info('<<< Exiting getAvatarHtml()');
        return this.getHelper().getAvatarHtml(id, 'small', 20);
    }

    /**
     * @param {string} entityType
     * @param {boolean} [isPlural]
     * @return {string}
     */
    translateEntityType(entityType, isPlural) {
		logger.info(`>>> Entering translateEntityType(entityType=${entityType},isPlural=${isPlural})`);
        let string = isPlural ?
            (this.translate(entityType, 'scopeNamesPlural') || '') :
            (this.translate(entityType, 'scopeNames') || '');

        string = string.toLowerCase();
		logger.debug(`translateEntityType(entityType=${entityType},isPlural=${isPlural}): string → ${string}`);

        if (this.toUpperCaseFirstLetter()) {
            string = Espo.Utils.upperCaseFirst(string);
        }

		logger.info(`<<< Exiting translateEntityType(entityType=${entityType},isPlural=${isPlural})`);
        return string;
    }

    /**
     * @property
     * @return {boolean}
     */
    toUpperCaseFirstLetter() {
		logger.info('>>> Entering toUpperCaseFirstLetter()');
        const language = this.getPreferences().get('language') || this.getConfig().get('language');

		logger.debug(`toUpperCaseFirstLetter(): language → ${language}`);
		logger.info('<<< Exiting toUpperCaseFirstLetter()');
        return ['de_DE', 'nl_NL'].includes(language);
    }

    /**
     * @protected
     * @param entityType
     * @param id
     * @return {string|null}
     */
    getIconHtml(entityType, id) {
		logger.info(`>>> Entering getIconHtml(entityType=${entityType},id=${id})`);
        const iconClass = this.getMetadata().get(`clientDefs.${entityType}.iconClass`);
        const color = this.getMetadata().get(`clientDefs.${entityType}.color`);
		logger.debug(`getIconHtml(entityType=${entityType},id=${id}): iconClass → ${iconClass}`);
		logger.debug(`getIconHtml(entityType=${entityType},id=${id}): color → ${color}`);

        if (!iconClass) {
            return null;
        }

        const span = document.createElement('span');
		logger.debug(`getIconHtml(entityType=${entityType},id=${id}): span → ${span}`);
        span.className = `action text-muted icon ${iconClass}`;
		logger.debug(`getIconHtml(entityType=${entityType},id=${id}): span.className → ${span.className}`);
        span.style.cursor = 'pointer';
        span.style.color = color ? color : '';
        span.title =  this.translate('View');
        span.dataset.action = 'quickView';
        span.dataset.id = id;
        span.dataset.scope = entityType;

		logger.info(`<<< Exiting getIconHtml(entityType=${entityType},id=${id})`);
        return span.outerHTML;
    }
}

export default BaseNotificationItemView;
