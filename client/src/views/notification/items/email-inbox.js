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

class EmailInboxNotificationItemView extends BaseNotificationItemView {

    messageName = 'emailInbox'

    // language=Handlebars
    templateContent = `
        <div class="stream-head-container">
            <div class="pull-left">{{{avatar}}}</div>
            <div class="stream-head-text-container">
                <span
                    class="fas fa-envelope text-muted action icon"
                    style="cursor: pointer;"
                    title="{{translate 'View'}}"
                    data-action="quickView"
                    data-id="{{model.attributes.relatedId}}"
                    data-scope="Email"
                ></span><span class="text-muted message">{{{message}}}</span>
            </div>
        </div>
        <div class="stream-date-container">
            <span class="text-muted small">{{{createdAt}}}</span>
        </div>
    `

    setup() {
		logger.debug('>>> Entering setup()');
        /** @type {{userId: string, userName: string, emailName: string}} */
        const data = this.model.attributes.data || {};
		logger.debug(`setup(): data → ${data}`);

        this.userId = data.userId;

        this.messageData['entityType'] = this.translateEntityType('Email');
		logger.debug(`setup(): this.userId → ${this.userId}`);

        const entity = document.createElement('a');
		logger.debug(`setup(): entity → ${entity}`);
        entity.href = `#Email/view/${this.model.attributes.relatedId}`;
        entity.dataset.id = this.model.attributes.relatedId;
		logger.debug(`setup(): entity.href → ${entity.href}`);
        entity.dataset.scope = 'Email';
        entity.innerText = data.emailName;
		logger.debug(`setup(): entity.innerText → ${entity.innerText}`);

        const user = document.createElement('a');
		logger.debug(`setup(): user → ${user}`);
        user.href = `#User/view/${data.userId}`;
        user.dataset.id = data.userId;
		logger.debug(`setup(): user.href → ${user.href}`);
        user.dataset.scope = 'User';
        user.innerText = data.userName;
		logger.debug(`setup(): user.innerText → ${user.innerText}`);

        this.messageData['entity'] = entity;
        this.messageData['user'] = user;

        this.createMessage();
		logger.debug('<<< Exiting setup()');
    }
}

export default EmailInboxNotificationItemView;
