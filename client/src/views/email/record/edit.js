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

/** @module views/email/record/edit */

import EditRecordView from 'views/record/edit';
import EmailDetailRecordView from 'views/email/record/detail';
const logger = console;

class EmailEditRecordView extends EditRecordView {

    init() {
		logger.debug('>>> Entering init()');
        super.init();

        EmailDetailRecordView.prototype.layoutNameConfigure.call(this);
		logger.debug('<<< Exiting init()');
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        if (['Archived', 'Sent'].includes(this.model.get('status'))) {
            this.shortcutKeyCtrlEnterAction = 'save';
        }

        this.addDropdownItem({
            name: 'send',
            label: 'Send',
            onClick: () => this.actionSend(),
        });

		logger.debug(`setup(): this.shortcutKeyCtrlEnterAction → ${this.shortcutKeyCtrlEnterAction}`);
        this.controlSendButton();

        if (this.model.get('status') === 'Draft') {
            this.setFieldReadOnly('dateSent');

            // Not implemented for detail view yet.
            this.hideField('selectTemplate');
        }

        this.handleAttachmentField();
        this.handleCcField();
        this.handleBccField();

        this.listenTo(this.model, 'change:attachmentsIds', () => this.handleAttachmentField());
        this.listenTo(this.model, 'change:cc', () => this.handleCcField());
        this.listenTo(this.model, 'change:bcc', () => this.handleBccField());
		logger.debug('<<< Exiting setup()');
    }

    handleAttachmentField() {
		logger.debug('>>> Entering handleAttachmentField()');
        if (
            (this.model.get('attachmentsIds') || []).length === 0 &&
            !this.isNew &&
            this.model.get('status') !== 'Draft'
        ) {
            this.hideField('attachments');

            return;
        }

        this.showField('attachments');
		logger.debug('<<< Exiting handleAttachmentField()');
    }

    handleCcField() {
		logger.debug('>>> Entering handleCcField()');
        if (!this.model.get('cc') && this.model.get('status') !== 'Draft') {
            this.hideField('cc');
        } else {
            this.showField('cc');
			logger.debug('<<< Exiting handleCcField()');
        }
    }

    handleBccField() {
		logger.debug('>>> Entering handleBccField()');
        if (!this.model.get('bcc') && this.model.get('status') !== 'Draft') {
            this.hideField('bcc');
        } else {
            this.showField('bcc');
			logger.debug('<<< Exiting handleBccField()');
        }
    }

    controlSendButton()  {
        const status = this.model.get('status');
		logger.debug(`controlSendButton(): status → ${status}`);

        if (status === 'Draft') {
			logger.debug('>>> Entering controlSendButton()');
            this.showActionItem('send');

			logger.debug('<<< Exiting controlSendButton()');
            return;
        }

        this.hideActionItem('send');
    }

    // noinspection JSUnusedGlobalSymbols
    actionSaveDraft() {
		logger.debug('>>> Entering actionSaveDraft()');
        this.actionSaveAndContinueEditing();
		logger.debug('<<< Exiting actionSaveDraft()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionSend() {
		logger.debug('>>> Entering actionSend()');
        EmailDetailRecordView.prototype.send.call(this)
            .then(() => this.exit())
            .catch(() => {});
			logger.error('Exception in actionSend()');
    }

    /**
     * @protected
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyCtrlS(e) {
		logger.debug(`>>> Entering handleShortcutKeyCtrlS(e=${e})`);
        if (this.inlineEditModeIsOn || this.buttonsDisabled) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        if (this.mode !== this.MODE_EDIT) {
            return;
        }

        if (!this.saveAndContinueEditingAction) {
            return;
        }

        if (!this.hasAvailableActionItem('saveAndContinueEditing')) {
            return;
        }

        this.actionSaveAndContinueEditing();
		logger.debug(`<<< Exiting handleShortcutKeyCtrlS(e=${e})`);
    }
}

export default EmailEditRecordView;
