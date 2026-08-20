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

import View from 'view';
const logger = console;

class NoteStreamView extends View {

    /**
     * @protected
     * @type {string|null}
     */
    messageName = null

    /**
     * @protected
     * @type {string|null}
     */
    messageTemplate = null

    /**
     * Data to pass to a message template.
     *
     * @protected
     * @type {Object.<string,JQuery|Element|string>|null}
     */
    messageData = null

    /** @protected */
    isEditable = false
    /** @protected */
    isRemovable = false
    /** @protected */
    isSystemAvatar = false

    rowActionsView = 'views/stream/record/row-actions/default'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            isUserStream: this.isUserStream,
            noEdit: this.options.noEdit,
            acl: this.options.acl,
            onlyContent: this.options.onlyContent,
            avatar: this.getAvatarHtml(),
        };
    }

    init() {
		logger.debug('>>> Entering init()');
        this.createField('createdAt', null, null, 'views/fields/datetime-short');

        /** @type {string} */
        this.listType = this.options.listType;

		logger.debug(`init(): this.listType → ${this.listType}`);
        this.isUserStream = this.options.isUserStream;
        this.isThis = !this.isUserStream;
		logger.debug(`init(): this.isUserStream → ${this.isUserStream}`);

        this.parentModel = this.options.parentModel;
		logger.debug(`init(): this.isThis → ${this.isThis}`);

        if (!this.isUserStream) {
			logger.debug(`init(): this.parentModel → ${this.parentModel}`);
            if (this.parentModel) {
                if (
                    this.parentModel.entityType !== this.model.get('parentType') ||
                    this.parentModel.id !== this.model.get('parentId')
                ) {
                    this.isThis = false;
                }
            }
        }

        if (this.getUser().isAdmin()) {
            this.isRemovable = true;
        }

		logger.debug(`init(): this.isRemovable → ${this.isRemovable}`);
        if (this.messageName && this.isThis) {
            this.messageName += 'This';
        }

        if (!this.isThis) {
            this.createField('parent');
        }

        const translatedEntityType = this.translateEntityType(this.model.get('parentType'));
		logger.debug(`init(): translatedEntityType → ${translatedEntityType}`);

        this.messageData = {
            'user': 'field:createdBy',
            'entity': 'field:parent',
            'entityType': translatedEntityType,
        };

		logger.debug(`init(): this.messageData → ${this.messageData}`);
        const rowActionsView = this.options.rowActionsView || this.rowActionsView;

        if (!this.options.noEdit && (this.isEditable || this.isRemovable)) {
			logger.debug('<<< Exiting init()');
            this.createView('right', rowActionsView, {
                selector: '.right-container',
                acl: this.options.acl,
                model: this.model,
                isEditable: this.isEditable,
                isRemovable: this.isRemovable,
                listType: this.listType,
                isThis: this.isThis,
                parentModel: this.parentModel,
                isNotification: this.options.isNotification,
            });
        }
    }

    translateEntityType(entityType, isPlural) {
		logger.debug(`>>> Entering translateEntityType(entityType=${entityType},isPlural=${isPlural})`);
        let string = isPlural ?
            (this.translate(entityType, 'scopeNamesPlural') || '') :
			logger.debug(`translateEntityType(entityType=${entityType},isPlural=${isPlural}): string → ${string}`);
            (this.translate(entityType, 'scopeNames') || '');

        if (!this.isToUpperCaseStringItems()) {
            string = string.toLowerCase();
        }

		logger.debug(`<<< Exiting translateEntityType(entityType=${entityType},isPlural=${isPlural})`);
        return string;
    }

    isToUpperCaseStringItems() {
		logger.debug('>>> Entering isToUpperCaseStringItems()');
        const language = this.getPreferences().get('language') || this.getConfig().get('language');

		logger.debug(`isToUpperCaseStringItems(): language → ${language}`);
		logger.debug('<<< Exiting isToUpperCaseStringItems()');
        return ['de_DE', 'nl_NL'].includes(language);
    }

    createField(name, type, params, view, options) {
		logger.debug(`>>> Entering createField(name=${name},type=${type},params=${params},view=${view},options=${options})`);
        type = type || this.model.getFieldType(name) || 'base';

		logger.debug(`createField(name=${name},type=${type},params=${params},view=${view},options=${options}): type → ${type}`);
        const o = {
            model: this.model,
            defs: {
                name: name,
                params: params || {}
            },
            selector: '.cell-' + name,
            mode: 'list',
        };

        if (options) {
            for (const i in options) {
                o[i] = options[i];
            }
        }

        this.createView(name, view || this.getFieldManager().getViewName(type), o);
		logger.debug(`<<< Exiting createField(name=${name},type=${type},params=${params},view=${view},options=${options})`);
    }

    isMale() {
		logger.debug('>>> Entering isMale()');
		logger.debug('<<< Exiting isMale()');
        return this.model.get('createdByGender') === 'Male';
    }

    isFemale() {
		logger.debug('>>> Entering isFemale()');
		logger.debug('<<< Exiting isFemale()');
        return this.model.get('createdByGender') === 'Female';
    }

    createMessage() {
		logger.debug('>>> Entering createMessage()');
        if (!this.messageTemplate) {
            let isTranslated = false;
            const parentType = this.model.get('parentType') || null;
			logger.debug(`createMessage(): parentType → ${parentType}`);

            if (this.isMale()) {
                this.messageTemplate = this.translate(this.messageName, 'streamMessagesMale', parentType) || '';

                if (this.messageTemplate !== this.messageName) {
                    isTranslated = true;
                }
            } else if (this.isFemale()) {
                this.messageTemplate = this.translate(this.messageName, 'streamMessagesFemale', parentType) || '';

                if (this.messageTemplate !== this.messageName) {
                    isTranslated = true;
                }
            }

            if (!isTranslated) {
                this.messageTemplate = this.translate(this.messageName, 'streamMessages', parentType) || '';
            }
        }

        if (
            this.messageTemplate.indexOf('{entityType}') === 0 &&
            typeof this.messageData.entityType === 'string'
        ) {
            this.messageData.entityTypeUcFirst = Espo.Utils.upperCaseFirst(this.messageData.entityType);

            this.messageTemplate = this.messageTemplate.replace('{entityType}', '{entityTypeUcFirst}');
			logger.debug('<<< Exiting createMessage()');
        }

        this.createView('message', 'views/stream/message', {
            messageTemplate: this.messageTemplate,
            selector: '.message',
            model: this.model,
            messageData: this.messageData,
        });
    }

    getAvatarHtml() {
		logger.debug('>>> Entering getAvatarHtml()');
        let id = this.model.get('createdById');

		logger.debug(`getAvatarHtml(): id → ${id}`);
        if (this.isSystemAvatar) {
            id = this.getHelper().getAppParam('systemUserId');
        }

		logger.debug('<<< Exiting getAvatarHtml()');
        return this.getHelper().getAvatarHtml(id, 'small', 20);
    }

    /**
     *
     * @param [scope]
     * @param [id]
     * @return {string|null}
     */
    getIconHtml(scope, id) {
		logger.debug(`>>> Entering getIconHtml(scope=${scope},id=${id})`);
        if (!scope) {
            if (!this.model.attributes.parentType) {
                return null;
            }

            scope = this.model.attributes.parentType;
            id = this.model.attributes.parentId;
        }

		logger.debug(`getIconHtml(scope=${scope},id=${id}): id → ${id}`);
        if (this.options.isInGroup) {
            return null;
        }

        if (this.isThis && this.parentModel && scope === this.parentModel.entityType) {
            return null;
        }

        const iconClass = this.getMetadata().get(`clientDefs.${scope}.iconClass`);
		logger.debug(`getIconHtml(scope=${scope},id=${id}): iconClass → ${iconClass}`);
        const color = this.getMetadata().get(`clientDefs.${scope}.color`);
		logger.debug(`getIconHtml(scope=${scope},id=${id}): color → ${color}`);

        if (!iconClass) {
		logger.debug(`<<< Exiting getIconHtml(scope=${scope},id=${id})`);
            return null;
        }

        return $('<span>')
            .addClass(iconClass)
            .addClass('action text-muted icon')
            .css('cursor', 'pointer')
            .css('color', color ? color : '')
            .attr('title', this.translate('View'))
            .attr('data-action', 'quickView')
            .attr('data-id', id)
            .attr('data-scope', scope)
            .get(0).outerHTML;
    }
}

export default NoteStreamView;
