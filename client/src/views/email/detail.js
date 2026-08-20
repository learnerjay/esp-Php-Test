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

import DetailView from 'views/detail';
import EmailHelper from 'email-helper';
import RecordModal from 'helpers/record-modal';
import SelectOneAttachmentModalView from 'views/attachment/modals/select-one';
import Utils from 'utils';
import Ui from 'ui';
const logger = console;

class EmailDetailView extends DetailView {

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        const status = this.model.get('status');
		logger.debug(`setup(): status → ${status}`);

        if (status === 'Draft') {
            this.menu = {
                'buttons': [],
                'dropdown': [],
                'actions': []
            };
        }
        else {
			logger.debug(`setup(): this.menu → ${this.menu}`);
            this.addMenuItem('buttons', {
                name: 'reply',
                label: 'Reply',
                action: this.getPreferences().get('emailReplyToAllByDefault') ? 'replyToAll' : 'reply',
                style: 'danger',
                className: 'btn-s-wide',
            }, true);

            this.addMenuItem('dropdown', false);

            if (status === 'Archived') {
                if (!this.model.get('parentId')) {
                    this.addMenuItem('dropdown', {
                        label: 'Create Lead',
                        action: 'createLead',
                        acl: 'create',
                        aclScope: 'Lead',
                        iconClass: 'fas fa-plus',
                    });

                    this.addMenuItem('dropdown', {
                        label: 'Create Contact',
                        action: 'createContact',
                        acl: 'create',
                        aclScope: 'Contact',
                        iconClass: 'fas fa-plus',
                    });
                }
            }

            this.addMenuItem('dropdown', {
                label: 'Create Task',
                action: 'createTask',
                acl: 'create',
                aclScope: 'Task',
                iconClass: 'fas fa-plus',
            });

            if (this.model.get('parentType') !== 'Case' || !this.model.get('parentId')) {
                this.addMenuItem('dropdown', {
                    label: 'Create Case',
                    action: 'createCase',
                    acl: 'create',
                    aclScope: 'Case',
                    iconClass: 'fas fa-plus',
                });
            }

            if (this.getAcl().checkScope('Document', 'create')) {
                if (
                    this.model.get('attachmentsIds') === undefined ||
                    this.model.getLinkMultipleIdList('attachments').length
                ) {
                    this.addMenuItem('dropdown', {
                        text: this.translate('Create Document', 'labels', 'Document'),
                        action: 'createDocument',
                        acl: 'create',
                        aclScope: 'Document',
                        hidden: this.model.get('attachmentsIds') === undefined,
                        iconClass: 'fas fa-plus',
                    });

                    if (this.model.get('attachmentsIds') === undefined) {
                        this.listenToOnce(this.model, 'sync', () => {
                            if (this.model.getLinkMultipleIdList('attachments').length) {
                                this.showHeaderActionItem('createDocument');
                            }
                        });
                    }
                }
            }
        }

        this.listenTo(this.model, 'change:isImportant change:inTrash change:inArchive change:groupStatusFolder', () => {
            if (!this.isRendered()) {
                return;
            }

            const headerView = this.getHeaderView();
			logger.debug(`setup(): headerView → ${headerView}`);

            if (headerView) {
                headerView.reRender();
            }
        });

        this.shortcutKeys['Control+Backspace'] = e => {
            if (Utils.isKeyEventInTextInput(e)) {
                return;
            }

            const recordView = /** @type {module:views/email/record/detail} */ this.getRecordView();

            if (!this.model.get('isUsers') || this.model.get('inArchive')) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            recordView.actionMoveToArchive();
        };

        this.shortcutKeys['Control+Delete'] = e => {
            if (Utils.isKeyEventInTextInput(e)) {
                return;
            }

            const recordView = /** @type {module:views/email/record/detail} */ this.getRecordView();

            if (!this.model.get('isUsers') || this.model.get('inTrash')) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            recordView.actionMoveToTrash();
        };

        this.shortcutKeys['Control+KeyI'] = e => {
            if (Utils.isKeyEventInTextInput(e)) {
                return;
            }

            const recordView = /** @type {module:views/email/record/detail} */ this.getRecordView();

            if (!this.model.get('isUsers')) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            this.model.get('isImportant') ?
                recordView.actionMarkAsNotImportant() :
                recordView.actionMarkAsImportant();
        };

        this.shortcutKeys['Control+KeyM'] = e => {
            if (Utils.isKeyEventInTextInput(e)) {
                return;
            }

            const recordView = /** @type {module:views/email/record/detail} */ this.getRecordView();
			logger.debug(`setup(): recordView → ${recordView}`);

            if (!this.model.get('isUsers')) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            recordView.actionMoveToFolder();
			logger.debug('<<< Exiting setup()');
        };
    }

    // noinspection JSUnusedGlobalSymbols
    async actionCreateLead() {
		logger.debug('>>> Entering actionCreateLead()');
        const attributes = {};

        const emailHelper = new EmailHelper();
		logger.debug(`actionCreateLead(): emailHelper → ${emailHelper}`);

        const fromString = this.model.get('fromString') || this.model.get('fromName');
		logger.debug(`actionCreateLead(): fromString → ${fromString}`);

        if (fromString) {
            const fromName = emailHelper.parseNameFromStringAddress(fromString);

            if (fromName) {
                const firstName = fromName.split(' ').slice(0, -1).join(' ');
                const lastName = fromName.split(' ').slice(-1).join(' ');

                attributes.firstName = firstName;
                attributes.lastName = lastName;
            }
        }

		logger.debug(`actionCreateLead(): attributes.firstName → ${attributes.firstName}`);
		logger.debug(`actionCreateLead(): attributes.lastName → ${attributes.lastName}`);
        if (this.model.get('replyToString')) {
            const str = this.model.get('replyToString');
			logger.debug(`actionCreateLead(): str → ${str}`);
            const p = (str.split(';'))[0];
			logger.debug(`actionCreateLead(): p → ${p}`);

            attributes.emailAddress = emailHelper.parseAddressFromStringAddress(p);

            const fromName = emailHelper.parseNameFromStringAddress(p);
			logger.debug(`actionCreateLead(): fromName → ${fromName}`);

            if (fromName) {
                const firstName = fromName.split(' ').slice(0, -1).join(' ');
				logger.debug(`actionCreateLead(): firstName → ${firstName}`);
                const lastName = fromName.split(' ').slice(-1).join(' ');
				logger.debug(`actionCreateLead(): lastName → ${lastName}`);

                attributes.firstName = firstName;
                attributes.lastName = lastName;
            }
        }

        if (!attributes.emailAddress) {
            attributes.emailAddress = this.model.get('from');
        }

        attributes.originalEmailId = this.model.id;
		logger.debug(`actionCreateLead(): attributes.originalEmailId → ${attributes.originalEmailId}`);

        const helper = new RecordModal();

        const modalView = await helper.showCreate(this, {
            entityType: 'Lead',
            attributes: attributes,
            afterSave: () => {
                this.model.fetch();
				const _start = Date.now();
				logger.info(`actionCreateLead(): API call took ${Date.now() - _start} ms`);
				logger.debug(`actionCreateLead(): helper → ${helper}`);

                this.removeMenuItem('createContact');
                this.removeMenuItem('createLead');
            },
        })

        this.listenTo(modalView, 'before:save', () => {
            if (this.getRecordView().blockUpdateWebSocket) {
                this.getRecordView().blockUpdateWebSocket(true);
				logger.debug('<<< Exiting actionCreateLead()');
            }
        });
    }

    // noinspection JSUnusedGlobalSymbols
    async actionCreateCase() {
		logger.debug('>>> Entering actionCreateCase()');
        const attributes = {};

        const parentId = this.model.get('parentId');
		logger.debug(`actionCreateCase(): parentId → ${parentId}`);
        const parentType = this.model.get('parentType');
		logger.debug(`actionCreateCase(): parentType → ${parentType}`);
        const parentName = this.model.get('parentName');
		logger.debug(`actionCreateCase(): parentName → ${parentName}`);

        const accountId = this.model.get('accountId');
		logger.debug(`actionCreateCase(): accountId → ${accountId}`);
        const accountName = this.model.get('accountName');
		logger.debug(`actionCreateCase(): accountName → ${accountName}`);

        if (parentId) {
            if (parentType === 'Account') {
                attributes.accountId = parentId;
                attributes.accountName = parentName;
            } else if (parentType === 'Contact') {
                attributes.contactId = parentId;
                attributes.contactName = parentName;

                attributes.contactsIds = [parentId];
                attributes.contactsNames = {};
                attributes.contactsNames[parentId] = parentName;

                if (accountId) {
                    attributes.accountId = accountId;
                    attributes.accountName = accountName || accountId;
                }
            } else if (parentType === 'Lead') {
                attributes.leadId = parentId;
                attributes.leadName = parentName;
            }
        }

		logger.debug(`actionCreateCase(): attributes.accountId → ${attributes.accountId}`);
		logger.debug(`actionCreateCase(): attributes.accountName → ${attributes.accountName}`);
		logger.debug(`actionCreateCase(): attributes.contactId → ${attributes.contactId}`);
		logger.debug(`actionCreateCase(): attributes.contactName → ${attributes.contactName}`);
		logger.debug(`actionCreateCase(): attributes.contactsIds → ${attributes.contactsIds}`);
		logger.debug(`actionCreateCase(): attributes.contactsNames → ${attributes.contactsNames}`);
		logger.debug(`actionCreateCase(): attributes.leadId → ${attributes.leadId}`);
		logger.debug(`actionCreateCase(): attributes.leadName → ${attributes.leadName}`);
        attributes.originalEmailId = this.model.id;
		logger.debug(`actionCreateCase(): attributes.originalEmailId → ${attributes.originalEmailId}`);
        attributes.name = this.model.get('name');
        attributes.description = this.model.get('bodyPlain') || '';

        const attachmentIds = this.model.get('attachmentsIds') || [];
		logger.debug(`actionCreateCase(): attachmentIds → ${attachmentIds}`);

        Espo.Ui.notifyWait();

        if (attachmentIds.length) {
            /** @type {Record} data */
            const data = await Espo.Ajax.postRequest(`Email/${this.model.id}/attachments/copy`, {
                parentType: 'Case',
                field: 'attachments',
            });

			logger.debug(`actionCreateCase(): data → ${data}`);
            attributes.attachmentsIds = data.ids;
            attributes.attachmentsNames = data.names;
        }

		logger.debug(`actionCreateCase(): attributes.attachmentsIds → ${attributes.attachmentsIds}`);
        const helper = new RecordModal();

        const modalView = await helper.showCreate(this, {
            entityType: 'Case',
            attributes: attributes,
            afterSave: () => {
                this.model.fetch();
				const _start = Date.now();
				logger.info(`actionCreateCase(): API call took ${Date.now() - _start} ms`);
				logger.debug(`actionCreateCase(): helper → ${helper}`);

                this.removeMenuItem('createCase');
            },
        });

		logger.debug(`actionCreateCase(): attributes.attachmentsNames → ${attributes.attachmentsNames}`);
        this.listenTo(modalView, 'before:save', () => this.getRecordView().blockUpdateWebSocket(true));
		logger.debug('<<< Exiting actionCreateCase()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreateTask() {
		logger.debug('>>> Entering actionCreateTask()');
        const attributes = {};

        attributes.parentId = this.model.get('parentId');
        attributes.parentName = this.model.get('parentName');
        attributes.parentType = this.model.get('parentType');
        attributes.originalEmailId = this.model.id;
		logger.debug(`actionCreateTask(): attributes.originalEmailId → ${attributes.originalEmailId}`);

        const subject = this.model.attributes.name;

        attributes.description =
            `[${this.translate('Email', 'scopeNames')}: ${subject}](#Email/view/${this.model.id})\n`;

        const fullFormUrl = `#Task/create?emailId=${attributes.originalEmailId}`;

        const helper = new RecordModal();

        helper.showCreate(this, {
            entityType: 'Task',
            attributes: attributes,
            fullFormUrl: fullFormUrl,
            afterSave: () => {
                this.model.fetch();
				const _start = Date.now();
            },
            beforeRender: view => {
                const nameFieldView = view.getRecordView().getFieldView('name');
				logger.info(`actionCreateTask(): API call took ${Date.now() - _start} ms`);
				logger.debug(`actionCreateTask(): helper → ${helper}`);
				logger.debug(`actionCreateTask(): nameFieldView → ${nameFieldView}`);

                const nameOptionList = [];

                if (nameFieldView && nameFieldView.params.options) {
                    nameOptionList.push(...nameFieldView.params.options);
                }

                nameOptionList.push(this.translate('replyToEmail', 'nameOptions', 'Task'));

                view.getRecordView().setFieldOptionList('name', nameOptionList);
				logger.debug('<<< Exiting actionCreateTask()');
            },
        });
    }

    // noinspection JSUnusedGlobalSymbols
    async actionCreateContact() {
		logger.debug('>>> Entering actionCreateContact()');
        const attributes = {};

        const emailHelper = new EmailHelper();
		logger.debug(`actionCreateContact(): emailHelper → ${emailHelper}`);

        const fromString = this.model.get('fromString') || this.model.get('fromName');
		logger.debug(`actionCreateContact(): fromString → ${fromString}`);

        if (fromString) {
            const fromName = emailHelper.parseNameFromStringAddress(fromString);

            if (fromName) {
                const firstName = fromName.split(' ').slice(0, -1).join(' ');
                const lastName = fromName.split(' ').slice(-1).join(' ');

                attributes.firstName = firstName;
                attributes.lastName = lastName;
            }
        }

		logger.debug(`actionCreateContact(): attributes.firstName → ${attributes.firstName}`);
		logger.debug(`actionCreateContact(): attributes.lastName → ${attributes.lastName}`);
        if (this.model.get('replyToString')) {
            const str = this.model.get('replyToString');
			logger.debug(`actionCreateContact(): str → ${str}`);
            const p = (str.split(';'))[0];
			logger.debug(`actionCreateContact(): p → ${p}`);

            attributes.emailAddress = emailHelper.parseAddressFromStringAddress(p);

            const fromName = emailHelper.parseNameFromStringAddress(p);
			logger.debug(`actionCreateContact(): fromName → ${fromName}`);

            if (fromName) {
                const firstName = fromName.split(' ').slice(0, -1).join(' ');
				logger.debug(`actionCreateContact(): firstName → ${firstName}`);
                const lastName = fromName.split(' ').slice(-1).join(' ');
				logger.debug(`actionCreateContact(): lastName → ${lastName}`);

                attributes.firstName = firstName;
                attributes.lastName = lastName;
            }
        }

        if (!attributes.emailAddress) {
            attributes.emailAddress = this.model.get('from');
        }

        attributes.originalEmailId = this.model.id;
		logger.debug(`actionCreateContact(): attributes.originalEmailId → ${attributes.originalEmailId}`);

        const helper = new RecordModal();

        const modalView = await helper.showCreate(this, {
            entityType: 'Contact',
            attributes: attributes,
            afterSave: () => {
                this.model.fetch();
				const _start = Date.now();
				logger.info(`actionCreateContact(): API call took ${Date.now() - _start} ms`);
				logger.debug(`actionCreateContact(): helper → ${helper}`);

                this.removeMenuItem('createContact');
                this.removeMenuItem('createLead');
            },
        })

        this.listenTo(modalView, 'before:save', () => {
            this.getRecordView().blockUpdateWebSocket(true);
        });
		logger.debug('<<< Exiting actionCreateContact()');
    }

    /**
     * @private
     * @param {boolean} cc
     */
    async actionInternalReply(cc = false) {
		logger.debug(`>>> Entering actionInternalReply(cc=${cc})`);
        const emailHelper = new EmailHelper();

		logger.debug(`actionInternalReply(cc=${cc}): emailHelper → ${emailHelper}`);
        const attributes = emailHelper.getReplyAttributes(this.model, cc);
		logger.debug(`actionInternalReply(cc=${cc}): attributes → ${attributes}`);

        Ui.notifyWait();

        const viewName = this.getMetadata().get('clientDefs.Email.modalViews.compose') ||
            'views/modals/compose-email';

        const view = await this.createView('quickCreate', viewName, {
            attributes: attributes,
            focusForCreate: true,
        });

		logger.debug(`actionInternalReply(cc=${cc}): viewName → ${viewName}`);
		const _start = Date.now();
        this.listenTo(view, 'after:save', () => {
            this.model.fetch();
        });

		logger.info(`actionInternalReply(cc=${cc}): API call took ${Date.now() - _start} ms`);
        await view.render();

        Ui.notify();
		logger.debug(`<<< Exiting actionInternalReply(cc=${cc})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionReply() {
		logger.debug('>>> Entering actionReply()');
        this.actionInternalReply();
		logger.debug('<<< Exiting actionReply()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionReplyToAll() {
		logger.debug('>>> Entering actionReplyToAll()');
        this.actionInternalReply(true);
		logger.debug('<<< Exiting actionReplyToAll()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionForward() {
		logger.debug('>>> Entering actionForward()');
        const emailHelper = new EmailHelper();

		logger.debug(`actionForward(): emailHelper → ${emailHelper}`);
        Espo.Ui.notifyWait();

        Espo.Ajax
            .postRequest('Email/action/getDuplicateAttributes', {
                id: this.model.id,
            })
            .then(duplicateAttributes => {
                const model = this.model.clone();
				logger.debug(`actionForward(): model → ${model}`);

                model.set('body', duplicateAttributes.body);

                const attributes = emailHelper.getForwardAttributes(model);
				logger.debug(`actionForward(): attributes → ${attributes}`);

                attributes.attachmentsIds = duplicateAttributes.attachmentsIds;
                attributes.attachmentsNames = duplicateAttributes.attachmentsNames;

                Espo.Ui.notifyWait();

                const viewName = this.getMetadata().get('clientDefs.Email.modalViews.compose') ||
                    'views/modals/compose-email';

                this.createView('quickCreate', viewName, {
                    attributes: attributes,
                }, view => {
                    view.render();
					logger.debug(`actionForward(): viewName → ${viewName}`);

                    view.notify(false);
                });
            });
			logger.debug('<<< Exiting actionForward()');
    }

    getHeader() {
		logger.debug('>>> Entering getHeader()');
        const name = this.model.attributes.name;

		logger.debug(`getHeader(): name → ${name}`);
        const isImportant = this.model.attributes.isImportant;

        const inTrash = this.model.attributes.groupFolderId ?
            this.model.attributes.groupStatusFolder === 'Trash' :
            this.model.attributes.inTrash;

        const inArchive = this.model.attributes.groupFolderId ?
            this.model.attributes.groupStatusFolder === 'Archive' :
            this.model.attributes.inArchive;

        const scopeLabel = this.getLanguage().translate(this.scope, 'scopeNamesPlural');
		logger.debug(`getHeader(): scopeLabel → ${scopeLabel}`);

        let root = document.createElement('span');
		logger.warn(`getHeader(): root → ${root}`);
        root.text = scopeLabel;
        root.style.userSelect = 'none';
		logger.debug(`getHeader(): root.text → ${root.text}`);

        if (!this.rootLinkDisabled) {
            const a = document.createElement('a');
			logger.debug(`getHeader(): a → ${a}`);
            a.href = this.rootUrl;
            a.classList.add('action');
            a.dataset.action = 'navigateToRoot';
            a.text = scopeLabel;

            root = document.createElement('span');
            root.style.userSelect = 'none';
            root.append(a);
        }

        const iconHtml = this.getHeaderIconHtml();
		logger.debug(`getHeader(): iconHtml → ${iconHtml}`);

        if (iconHtml) {
            root.insertAdjacentHTML('afterbegin', iconHtml);
        }

        let styleClass = null;
		logger.debug(`getHeader(): styleClass → ${styleClass}`);

        if (isImportant) {
            styleClass = 'text-warning'
        } else if (inTrash) {
            styleClass = 'text-muted';
        } else if (inArchive) {
            styleClass = 'text-info';
        }

        const title = document.createElement('span');
		logger.debug(`getHeader(): title → ${title}`);
        title.classList.add('font-size-flexible', 'title')
        title.textContent = name;
		logger.debug(`getHeader(): title.textContent → ${title.textContent}`);

        if (styleClass) {
            title.classList.add(styleClass);
        }

        if (this.getRecordMode() === 'detail') {
            title.title = this.translate('clickToRefresh', 'messages');
            title.dataset.action = 'fullRefresh';
            title.style.cursor = 'pointer';
        }

		logger.debug('<<< Exiting getHeader()');
        return this.buildHeaderHtml([
            root,
            title,
        ]);
    }

    actionNavigateToRoot(data, event) {
		logger.debug(`>>> Entering actionNavigateToRoot(data=${data},event=${event})`);
        event.stopPropagation();

        this.getRouter().checkConfirmLeaveOut(() => {
            const rootUrl = this.options.rootUrl || this.options.params.rootUrl || '#' + this.scope;
			logger.debug(`actionNavigateToRoot(data=${data},event=${event}): rootUrl → ${rootUrl}`);

            const options = {
                isReturn: true,
                isReturnThroughLink: true,
            };

            this.getRouter().navigate(rootUrl, {trigger: false});
            this.getRouter().dispatch(this.scope, null, options);
        });
		logger.debug(`<<< Exiting actionNavigateToRoot(data=${data},event=${event})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreateDocument() {
		logger.debug('>>> Entering actionCreateDocument()');
        const attachmentIdList = this.model.getLinkMultipleIdList('attachments');

		logger.debug(`actionCreateDocument(): attachmentIdList → ${attachmentIdList}`);
        if (!attachmentIdList.length) {
            return;
        }

        const names = this.model.get('attachmentsNames') || {};
		logger.debug(`actionCreateDocument(): names → ${names}`);
        const types = this.model.get('attachmentsTypes') || {};
		logger.debug(`actionCreateDocument(): types → ${types}`);

        const proceed = async id => {
            const attributes = {};

            if (this.model.get('accountId')) {
                attributes.accountsIds = [this.model.get('accountId')];
                attributes.accountsNames = {};
                attributes.accountsNames[this.model.get('accountId')] = this.model.get('accountName');
            }

			logger.debug(`actionCreateDocument(): attributes.accountsNames → ${attributes.accountsNames}`);
            Espo.Ui.notifyWait();

            const attachment = await Espo.Ajax.postRequest(`Attachment/copy/${id}`, {
                relatedType: 'Document',
                field: 'file',
            })

            attributes.fileId = attachment.id;
			logger.debug(`actionCreateDocument(): attributes.fileId → ${attributes.fileId}`);
			logger.debug(`actionCreateDocument(): attributes.name → ${attributes.name}`);
            attributes.fileName = attachment.name;
			logger.debug(`actionCreateDocument(): attributes.fileName → ${attributes.fileName}`);
            attributes.name = attachment.name;

            const helper = new RecordModal();

            await helper.showCreate(this, {
                entityType: 'Document',
                attributes: attributes,
            });
        };

        if (attachmentIdList.length === 1) {
            proceed(attachmentIdList[0]);

            return;
        }

        const dataList = [];
		logger.debug(`actionCreateDocument(): dataList → ${dataList}`);

        attachmentIdList.forEach((id) => {
            dataList.push({
                id: id,
                name: names[id] || id,
                type: types[id],
            });
        });

        const modalView = new SelectOneAttachmentModalView({
            dataList: dataList,
            fieldLabel: this.translate('attachments', 'fields', 'Email'),
            onSelect: id => proceed(id),
        });

		logger.debug(`actionCreateDocument(): modalView → ${modalView}`);
        this.assignView('selectModal', modalView);

        modalView.render();
		logger.debug('<<< Exiting actionCreateDocument()');
    }
}

export default EmailDetailView;
