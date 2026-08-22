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

/** @module views/stream/notes/assign */

class AssignNoteStreamView extends NoteStreamView {

    template = 'stream/notes/assign'
    messageName = 'assign'

    init() {
		logger.debug('>>> Entering init()');
        if (this.getUser().isAdmin()) {
            this.isRemovable = true;
        }

		logger.debug(`init(): this.isRemovable → ${this.isRemovable}`);
        super.init();
		logger.debug('<<< Exiting init()');
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            iconHtml: this.getIconHtml(),
        };
    }

    /**
     * @typedef {{
     *    assignedUserId?: string,
     *     assignedUserName?: string,
     *     addedAssignedUsers?: {id: string, name: string|null}[],
     *     removedAssignedUsers?: {id: string, name: string|null}[],
     * }} module:views/stream/notes/assign~data
     */

    setup() {
		logger.debug('>>> Entering setup()');
        this.setupData();

        this.createMessage();
		logger.debug('<<< Exiting setup()');
    }

    setupData() {
		logger.debug('>>> Entering setupData()');
        /** @type {module:views/stream/notes/assign~data} */
        const data = this.model.get('data') || {};

        this.assignedUserId = data.assignedUserId || null;
        this.assignedUserName = data.assignedUserName || data.assignedUserId || null;

		logger.debug(`setupData(): this.assignedUserId → ${this.assignedUserId}`);
        if (data.addedAssignedUsers) {
            this.setupDataMulti(data);
			logger.debug(`setupData(): this.assignedUserName → ${this.assignedUserName}`);

            if (this.isThis) {
                this.messageName += 'This';
            }

            return;
        }

        this.messageData['assignee'] =
            $('<span>')
                .addClass('nowrap name-avatar')
                .append(
                    this.getHelper().getAvatarHtml(data.assignedUserId, 'small', 16, 'avatar-link'),
                    $('<a>')
                        .attr('href', `#User/view/${data.assignedUserId}`)
                        .text(this.assignedUserName)
                        .attr('data-scope', 'User')
                        .attr('data-id', data.assignedUserId)
                );

        if (this.isUserStream) {
            if (this.assignedUserId) {
                if (this.assignedUserId === this.model.get('createdById')) {
                    this.messageName += 'Self';
                } else {
                    if (this.assignedUserId === this.getUser().id) {
                        this.messageName += 'You';
                    }
                }
            } else {
                this.messageName += 'Void';
            }

            return;
        }

        if (this.assignedUserId) {
            if (this.assignedUserId === this.model.get('createdById')) {
                this.messageName += 'Self';
            }

            return;
        }

        this.messageName += 'Void';
		logger.debug('<<< Exiting setupData()');
    }

    /**
     * @private
     * @param {module:views/stream/notes/assign~data} data
     */
    setupDataMulti(data) {
		logger.debug(`>>> Entering setupDataMulti(data=${data})`);
        this.messageName = 'assignMultiAdd';

        const added = data.addedAssignedUsers;
        const removed = data.removedAssignedUsers;
		logger.debug(`setupDataMulti(data=${data}): this.messageName → ${this.messageName}`);

        if (!added || !removed) {
            return;
        }

        if (added.length && removed.length) {
            this.messageName = 'assignMultiAddRemove';
        } else if (removed.length) {
            this.messageName = 'assignMultiRemove';
        }

        if (added.length) {
            this.messageData['assignee'] = this.createUsersElement(added);
        }

        if (removed.length) {
            this.messageData['removedAssignee'] = this.createUsersElement(removed);
        }
		logger.debug(`<<< Exiting setupDataMulti(data=${data})`);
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

export default AssignNoteStreamView;
