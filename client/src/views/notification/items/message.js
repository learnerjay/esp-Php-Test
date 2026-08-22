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
import DOMPurify from 'dompurify';
import MailtoHelper from 'helpers/misc/mailto';
import Ui from 'ui';
const logger = console;

class MessageNotificationItemView extends BaseNotificationItemView {

    template = 'notification/items/message'

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            style: this.style,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        const data = /** @type {Object.<string, *>} */this.model.get('data') || {};

        const messageRaw = this.model.get('message') || data.message || '';
		logger.debug(`setup(): messageRaw → ${messageRaw}`);

        const message = this.getHelper().transformMarkdownText(messageRaw);
		logger.debug(`setup(): message → ${message}`);

        this.messageTemplate = DOMPurify.sanitize(message, {}).toString();

        this.userId = data.userId;
        this.style = data.style || 'text-muted';

        this.messageData['entityType'] = this.translateEntityType(data.entityType);
		logger.debug(`setup(): this.userId → ${this.userId}`);

        this.messageData['user'] =
            $('<a>')
                .attr('href', '#User/view/' + data.userId)
                .attr('data-id', data.userId)
                .attr('data-scope', 'User')
                .text(data.userName);
			logger.debug(`setup(): this.style → ${this.style}`);

        this.messageData['entity'] =
            $('<a>')
                .attr('href', '#' + data.entityType + '/view/' + data.entityId)
                .attr('data-id', data.entityId)
                .attr('data-scope', data.entityType)
                .text(data.entityName);

        this.createMessage();

        this.addActionHandler('mailTo', (_, target) => this.mailTo(target.dataset.emailAddress));
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @private
     * @param {string} emailAddress
     * @return {Promise<void>}
     */
    async mailTo(emailAddress) {
		logger.debug(`>>> Entering mailTo(emailAddress=${emailAddress})`);
        const attributes = {
            status: 'Draft',
            to: emailAddress,
        };

        const helper = new MailtoHelper();
		logger.debug(`mailTo(emailAddress=${emailAddress}): helper → ${helper}`);

        if (helper.toUse()) {
            document.location.href = helper.composeLink(attributes);

            return;
        }

        Ui.notifyWait();

        const view = await this.createView('dialog', 'views/modals/compose-email', {attributes: attributes});
		logger.debug(`mailTo(emailAddress=${emailAddress}): view → ${view}`);
        await view.render();

        Ui.notify();
		logger.debug(`<<< Exiting mailTo(emailAddress=${emailAddress})`);
    }
}

export default MessageNotificationItemView;
