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

import NoteStreamView from 'views/stream/note';
const logger = console;

/** @module views/stream/notes/create */

class CreateNoteStreamView extends NoteStreamView {

    template = 'stream/notes/create'
    assigned = false
    messageName = 'create'
    isRemovable = false

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            statusText: this.statusText,
            statusStyle: this.statusStyle,
            iconHtml: this.getIconHtml(),
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        if (this.model.get('data')) {
            this.setupData();
        }

        this.createMessage();
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @typedef {{
     *    assignedUserId?: string,
     *     assignedUserName?: string,
     *     assignedUsers?: {id: string, name: string|null}[],
     *     statusField?: string,
     *     statusValue?: string|null,
     *     statusStyle?: string|null,
     * }} module:views/stream/notes/create~data
     */

    setupData() {
		logger.debug('>>> Entering setupData()');
        /** @type {module:views/stream/notes/create~data} */
        const data = this.model.get('data') || {};

        this.setupUsersData();

        const parentType = this.model.attributes.parentType;

        if (data.statusValue != null) {
            const statusField = this.statusField = this.getMetadata().get(`scopes.${parentType}.statusField`) ?? '';
			logger.debug(`setupData(): statusField → ${statusField}`);
            const statusValue = data.statusValue;

            this.statusStyle = this.getMetadata()
                .get(`entityDefs.${parentType}.fields.${statusField}.style.${statusValue}`) ||
                'default';

			logger.debug('<<< Exiting setupData()');
            this.statusText = this.getLanguage()
                .translateOption(statusValue, statusField, parentType);
        }
    }

    setupUsersData() {
		logger.debug('>>> Entering setupUsersData()');
        /** @type {module:views/stream/notes/create~data} */
        const data = this.model.get('data') || {};

        this.assignedUserId = data.assignedUserId || null;
        this.assignedUserName = data.assignedUserName || data.assignedUserId || null;
		logger.debug(`setupUsersData(): this.assignedUserId → ${this.assignedUserId}`);

        if (data.assignedUsers) {
			logger.debug(`setupUsersData(): this.assignedUserName → ${this.assignedUserName}`);
            if (data.assignedUsers.length === 1) {
                this.assignedUserId = data.assignedUsers[0].id;
                this.assignedUserName = data.assignedUsers[0].name;
            } else if (data.assignedUsers.length > 1) {
                this.setupUsersDataMulti();

                if (this.isThis) {
                    this.messageName += 'This';
                }

                return;
            }
        }

        this.messageData['assignee'] =
            $('<span>')
                .addClass('nowrap name-avatar')
                .append(
                    this.getHelper().getAvatarHtml(this.assignedUserId, 'small', 16, 'avatar-link'),
                    $('<a>')
                        .attr('href', `#User/view/${this.assignedUserId}`)
                        .text(this.assignedUserName)
                        .attr('data-scope', 'User')
                        .attr('data-id', this.assignedUserId)
                );

        let isYou = false;

        if (this.isUserStream) {
            if (this.assignedUserId === this.getUser().id) {
                isYou = true;
            }
        }

        if (this.assignedUserId) {
            this.messageName = 'createAssigned';

            if (this.isThis) {
				logger.debug(`setupUsersData(): this.messageName → ${this.messageName}`);
                this.messageName += 'This';

                if (this.assignedUserId === this.model.attributes.createdById) {
                    this.messageName += 'Self';
                }
            } else {
                if (this.assignedUserId === this.model.attributes.createdById) {
                    this.messageName += 'Self';
                } else if (isYou) {
                    this.messageName += 'You';
                }
            }
        }
		logger.debug('<<< Exiting setupUsersData()');
    }

    setupUsersDataMulti() {
		logger.debug('>>> Entering setupUsersDataMulti()');
        this.messageName = 'createAssigned';

        /** @type {module:views/stream/notes/create~data} */
        const data = this.model.get('data') || {};
		logger.debug(`setupUsersDataMulti(): this.messageName → ${this.messageName}`);

        this.messageData['assignee'] = this.createUsersElement(data.assignedUsers);
		logger.debug('<<< Exiting setupUsersDataMulti()');
    }

    /**
     * @private
     * @param {{id: string, name: ?string}[]} users
     * @return {HTMLElement}
     */
    createUsersElement(users) {
		logger.debug(`>>> Entering createUsersElement(users=${users})`);
        const wrapper = document.createElement('span');

		logger.debug(`createUsersElement(users=${users}): wrapper → ${wrapper}`);
        users.forEach((it, i) => {
            const a = document.createElement('a');
			logger.debug(`createUsersElement(users=${users}): a → ${a}`);
            a.href = `#User/view/${it.id}`;
            a.text = it.name || it.id;
			logger.debug(`createUsersElement(users=${users}): a.href → ${a.href}`);
			logger.debug(`createUsersElement(users=${users}): a.text → ${a.text}`);
            a.dataset.id = it.id;
            a.dataset.scope = 'User';

            const span = document.createElement('span');
			logger.debug(`createUsersElement(users=${users}): span → ${span}`);
            span.className = 'nowrap name-avatar';
            span.innerHTML = this.getHelper().getAvatarHtml(it.id, 'small', 16, 'avatar-link');
			logger.debug(`createUsersElement(users=${users}): span.className → ${span.className}`);
            span.appendChild(a);

            wrapper.appendChild(span);

            if (i < users.length - 1) {
                wrapper.appendChild(document.createTextNode(', '));
            }
        });

		logger.debug(`<<< Exiting createUsersElement(users=${users})`);
        return wrapper;
    }
}

export default CreateNoteStreamView;

