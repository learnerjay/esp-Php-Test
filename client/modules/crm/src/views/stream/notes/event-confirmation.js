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

class EventConfirmationNoteView extends NoteStreamView {

    // language=Handlebars
    templateContent = `
        {{#unless noEdit}}
        <div class="pull-right right-container cell-buttons">
        {{{right}}}
        </div>
        {{/unless}}

        <div class="stream-head-container">
            <div class="pull-left">
                {{{avatar}}}
            </div>
            <div class="stream-head-text-container">
                {{#if iconHtml}}{{{iconHtml}}}{{/if}}
                <span class="text-muted message">{{{message}}}</span>
            </div>
        </div>
        <div class="stream-post-container">
            <span class="{{statusIconClass}} text-{{style}}"></span>
        </div>
        <div class="stream-date-container">
            <a class="text-muted small" href="#Note/view/{{model.id}}">{{{createdAt}}}</a>
        </div>
    `

    data() {
		logger.debug('>>> Entering data()');
        const statusIconClass = ({
            'success': 'fas fa-check fa-sm',
            'danger': 'fas fa-times fa-sm',
            'warning': 'fas fa-question fa-sm',
        })[this.style] || '';

		logger.debug('<<< Exiting data()');
        return {
            ...super.data(),
            statusText: this.statusText,
            style: this.style,
            statusIconClass: statusIconClass,
            iconHtml: this.getIconHtml(),
        };
    }

    init() {
		logger.debug('>>> Entering init()');
        if (this.getUser().isAdmin()) {
            this.isRemovable = true;
        }

		logger.debug(`init(): this.isRemovable → ${this.isRemovable}`);
        super.init();
		logger.debug('<<< Exiting init()');
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.inviteeType = this.model.get('relatedType');
        this.inviteeId = this.model.get('relatedId');
        this.inviteeName = this.model.get('relatedName');

        const data = this.model.get('data') || {};

        const status = data.status || 'Tentative';
		logger.debug(`setup(): status → ${status}`);
        this.style = data.style || 'default';
        this.statusText = this.getLanguage().translateOption(status, 'acceptanceStatus', 'Meeting');

        this.messageName = 'eventConfirmation' + status;

        if (this.isThis) {
            this.messageName += 'This';
			logger.debug(`setup(): this.style → ${this.style}`);
        }

        this.messageData['invitee'] =
            $('<a>')
                .attr('href', '#' + this.inviteeType + '/view/' + this.inviteeId)
                .attr('data-id', this.inviteeId)
                .attr('data-scope', this.inviteeType)
                .text(this.inviteeName);
			logger.debug(`setup(): this.messageName → ${this.messageName}`);

        this.createMessage();
		logger.debug('<<< Exiting setup()');
    }
}

// noinspection JSUnusedGlobalSymbols
export default EventConfirmationNoteView;
