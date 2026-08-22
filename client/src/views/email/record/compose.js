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

/** @module views/email/record/compose */

import EditRecordView from 'views/record/edit';
import EmailDetailRecordView from 'views/email/record/detail';
const logger = console;

class EmailComposeRecordView extends EditRecordView {

    isWide = true
    sideView = false

    /**
     * @private
     * @type {string|null}
     */
    initialBody

    /**
     * @private
     * @type {boolean|null}
     */
    initialIsHtml

    setupBeforeFinal() {
		logger.debug('>>> Entering setupBeforeFinal()');
        super.setupBeforeFinal();

        this.initialBody = this.model.attributes.body;
        this.initialIsHtml = this.model.attributes.isHtml;

        if (
            !this.model.attributes.isHtml &&
            this.getPreferences().get('emailReplyForceHtml')
        ) {
			logger.debug(`setupBeforeFinal(): this.initialIsHtml → ${this.initialIsHtml}`);
            this.initialBody = (this.initialBody || '').replace(/\n/g, '<br>') || null;
			logger.debug(`setupBeforeFinal(): this.initialBody → ${this.initialBody}`);
            this.initialIsHtml = true;
        }

        let body = this.initialBody;
		logger.debug(`setupBeforeFinal(): body → ${body}`);

        if (!this.options.signatureDisabled && this.hasSignature()) {
            let addSignatureMethod = 'prependSignature';

            if (this.options.appendSignature) {
                addSignatureMethod = 'appendSignature';
            }

            body = this[addSignatureMethod](body || '', this.initialIsHtml) || null;
        }

        this.model.set('body', body, {silent: true});
        this.model.set('isHtml', this.initialIsHtml, {silent: true});
		logger.debug('<<< Exiting setupBeforeFinal()');
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.isBodyChanged = false;

		logger.debug(`setup(): this.isBodyChanged → ${this.isBodyChanged}`);
        this.listenTo(this.model, 'change:body', () => {
            this.isBodyChanged = true;
        });

        if (!this.options.removeAttachmentsOnSelectTemplate) {
            this.initialAttachmentsIds = this.model.get('attachmentsIds') || [];
            this.initialAttachmentsNames = this.model.get('attachmentsNames') || {};
        }

        this.initInsertTemplate();

        if (this.options.selectTemplateDisabled) {
            this.hideField('selectTemplate');
			logger.debug('<<< Exiting setup()');
        }
    }

    initInsertTemplate() {
		logger.debug('>>> Entering initInsertTemplate()');
        this.listenTo(this.model, 'insert-template', data => {
            const body = this.model.get('body') || '';
			logger.debug(`initInsertTemplate(): body → ${body}`);

            let bodyPlain = body.replace(/<br\s*\/?>/mg, '');

            bodyPlain = bodyPlain.replace(/<\/p\s*\/?>/mg, '');
            bodyPlain = bodyPlain.replace(/ /g, '');
            bodyPlain = bodyPlain.replace(/\n/g, '');
			logger.debug(`initInsertTemplate(): bodyPlain → ${bodyPlain}`);

            const $div = $('<div>').html(bodyPlain);

            bodyPlain = $div.text();

            if (bodyPlain !== '' && this.isBodyChanged) {
                this.confirm({
                        message: this.translate('confirmInsertTemplate', 'messages', 'Email'),
                        confirmText: this.translate('Yes')
                    })
                    .then(() => this.insertTemplate(data));

                return;
            }

            this.insertTemplate(data);
        });
		logger.debug('<<< Exiting initInsertTemplate()');
    }

    /**
     * @param {{
     *     body: string | null,
     *     isHtml: boolean,
     *     subject?: string | null,
     *     attachmentsIds?: string[],
     *     attachmentsNames?: Record<string, string>,
     * }} data
     */
    insertTemplate(data) {
		logger.debug(`>>> Entering insertTemplate(data=${data})`);
        let body = data.body;

		logger.debug(`insertTemplate(data=${data}): body → ${body}`);
        if (this.hasSignature()) {
            body = this.appendSignature(body || '', data.isHtml);
        }

        if (this.initialBody && !this.isBodyChanged) {
            let initialBody = this.initialBody;
			logger.debug(`insertTemplate(data=${data}): initialBody → ${initialBody}`);

            if (data.isHtml !== this.initialIsHtml) {
                if (data.isHtml) {
                    initialBody = this.plainToHtml(initialBody);
                } else {
                    initialBody = this.htmlToPlain(initialBody);
                }
            }

            body += initialBody;
        }

        // @todo Revise.
        this.model.set('body', '');

        const attributes = {
            isHtml: data.isHtml,
            body: body,
        };

        if (data.subject) {
            attributes.name = data.subject;
			logger.debug(`insertTemplate(data=${data}): attributes.name → ${attributes.name}`);
        }

        if (!this.options.removeAttachmentsOnSelectTemplate) {
            this.initialAttachmentsIds.forEach((id) => {
                if (data.attachmentsIds) {
                    data.attachmentsIds.push(id);
                }

                if (data.attachmentsNames) {
                    data.attachmentsNames[id] = this.initialAttachmentsNames[id] || id;
                }
            });
        }

        // Prevents highlight.
        const skipAttachments = !data.attachmentsIds?.length && !this.model.attributes.attachmentsIds?.length;

        if (!skipAttachments) {
            attributes.attachmentsIds = data.attachmentsIds;
			logger.debug(`insertTemplate(data=${data}): attributes.attachmentsIds → ${attributes.attachmentsIds}`);
            attributes.attachmentsNames = data.attachmentsNames;
			logger.debug(`insertTemplate(data=${data}): attributes.attachmentsNames → ${attributes.attachmentsNames}`);
        }

        this.model.setMultiple(attributes, {highlight: true});

        this.isBodyChanged = false;
		logger.debug(`insertTemplate(data=${data}): this.isBodyChanged → ${this.isBodyChanged}`);
    }

    prependSignature(body, isHtml) {
		logger.debug(`>>> Entering prependSignature(body=${body},isHtml=${isHtml})`);
        if (isHtml) {
            let signature = this.getSignature();

            if (body) {
                signature += '';
            }

            return'<p><br></p>' + signature + body;
        }

        let signature = this.getPlainTextSignature();

        if (body) {
            signature += '\n';
        }

		logger.debug(`<<< Exiting prependSignature(body=${body},isHtml=${isHtml})`);
        return '\n\n' + signature + body;
    }

    appendSignature(body, isHtml) {
		logger.debug(`>>> Entering appendSignature(body=${body},isHtml=${isHtml})`);
        if (isHtml) {
            const signature = this.getSignature();

            return  body + '' + signature;
        }

        const signature = this.getPlainTextSignature();

		logger.debug(`<<< Exiting appendSignature(body=${body},isHtml=${isHtml})`);
        return body + '\n\n' + signature;
    }

    hasSignature() {
		logger.debug('>>> Entering hasSignature()');
		logger.debug('<<< Exiting hasSignature()');
        return !!this.getPreferences().get('signature');
    }

    getSignature() {
		logger.debug('>>> Entering getSignature()');
		logger.debug('<<< Exiting getSignature()');
        return this.getPreferences().get('signature') || '';
    }

    getPlainTextSignature() {
		logger.debug('>>> Entering getPlainTextSignature()');
        let value = this.getSignature().replace(/<br\s*\/?>/mg, '\n');

        value = $('<div>').html(value).text();
		logger.debug(`getPlainTextSignature(): value → ${value}`);

		logger.debug('<<< Exiting getPlainTextSignature()');
        return value;
    }

    afterSave() {
		logger.debug('>>> Entering afterSave()');
        super.afterSave();

        if (this.isSending && this.model.get('status') === 'Sent') {
            Espo.Ui.success(this.translate('emailSent', 'messages', 'Email'));
			logger.debug('<<< Exiting afterSave()');
        }
    }

    send() {
		logger.debug('>>> Entering send()');
        EmailDetailRecordView.prototype.send.call(this);
		logger.debug('<<< Exiting send()');
    }

    /**
     * @param {module:views/record/base~saveOptions} [options] Options.
     * @return {Promise}
     */
    saveDraft(options) {
		logger.debug(`>>> Entering saveDraft(options=${options})`);
        const model = this.model;

        model.set('status', 'Draft');

        const subjectView = this.getFieldView('subject');
		logger.debug(`saveDraft(options=${options}): subjectView → ${subjectView}`);

        if (subjectView) {
            subjectView.fetchToModel();

            if (!model.get('name')) {
                model.set('name', this.translate('No Subject', 'labels', 'Email'));
            }
        }

		logger.debug(`<<< Exiting saveDraft(options=${options})`);
        return this.save(options);
    }

    htmlToPlain(text) {
		logger.debug(`>>> Entering htmlToPlain(text=${text})`);
        text = text || '';

		logger.debug(`htmlToPlain(text=${text}): text → ${text}`);
        let value = text.replace(/<br\s*\/?>/mg, '\n');

        value = value.replace(/<\/p\s*\/?>/mg, '\n\n');
		logger.debug(`htmlToPlain(text=${text}): value → ${value}`);

        const $div = $('<div>').html(value);

        $div.find('style').remove();
        $div.find('link[ref="stylesheet"]').remove();

        value =  $div.text();

		logger.debug(`<<< Exiting htmlToPlain(text=${text})`);
        return value;
    }

    plainToHtml(html) {
		logger.debug(`>>> Entering plainToHtml(html=${html})`);
        html = html || '';

		logger.debug(`plainToHtml(html=${html}): html → ${html}`);
		logger.debug(`<<< Exiting plainToHtml(html=${html})`);
        return html.replace(/\n/g, '<br>');
    }

    // noinspection JSUnusedGlobalSymbols
    errorHandlerSendingFail(data) {
		logger.debug(`>>> Entering errorHandlerSendingFail(data=${data})`);
        EmailDetailRecordView.prototype.errorHandlerSendingFail.call(this, data);
		logger.debug(`<<< Exiting errorHandlerSendingFail(data=${data})`);
    }

    focusForCreate() {
		logger.debug('>>> Entering focusForCreate()');
        if (!this.model.get('to')) {
            this.$el
                .find('.field[data-name="to"] input')
                .focus();

            return;
        }

        if (!this.model.get('subject')) {
            this.$el
                .find('.field[data-name="subject"] input')
                .focus();

            return;
        }

        if (this.model.get('isHtml')) {
            const $div = this.$el.find('.field[data-name="body"] .note-editable');

            if (!$div.length) {
                return;
            }

            $div.focus();

            return;
        }

        this.$el
            .find('.field[data-name="body"] textarea')
            .prop('selectionEnd', 0)
            .focus();
			logger.debug('<<< Exiting focusForCreate()');
    }
}

export default EmailComposeRecordView;
