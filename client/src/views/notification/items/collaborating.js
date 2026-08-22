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

import BaseNotificationItemView from 'views/notification/items/base';
const logger = console;

// noinspection JSUnusedGlobalSymbols
export default class CollaboratingNotificationItemView extends BaseNotificationItemView {

    // language=Handlebars
    templateContent = `
        <div class="stream-head-container">
            <div class="pull-left">
                {{{avatar}}}
            </div>
            <div class="stream-head-text-container text-muted">
                {{#if iconHtml}}{{{iconHtml}}}{{/if}}<span class="message"">{{{message}}}</span>
            </div>
        </div>

        <div class="stream-date-container">
            <span class="text-muted small">{{{createdAt}}}</span>
        </div>
    `

    messageName = 'addedToCollaborators'

    data() {
		logger.debug('>>> Entering data()');
        const iconHtml = this.model.attributes.relatedType && this.model.attributes.relatedId ?
            this.getIconHtml(this.model.attributes.relatedType, this.model.attributes.relatedId) : null;

		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            iconHtml: iconHtml,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.userId = this.model.attributes.createdById;

        this.messageData['user'] = (() => {
            const element = document.createElement('a');
			logger.debug(`setup(): element → ${element}`);
			logger.debug(`setup(): this.userId → ${this.userId}`);
            element.href = `#User/view/${this.model.attributes.createdById}`;
			logger.debug(`setup(): element.href → ${element.href}`);
            element.dataset.id = this.model.attributes.createdById;
            element.dataset.scope = 'User';
            element.textContent = this.model.attributes.createdByName;
			logger.debug(`setup(): element.textContent → ${element.textContent}`);

            return element;
        })();

        this.messageData['entityType'] = this.translateEntityType(this.model.attributes.relatedType);

        this.messageData['entity'] = 'field:related';

        this.createMessage();
		logger.debug('<<< Exiting setup()');
    }
}
