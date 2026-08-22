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

import LinkFieldView, {LinkOptions, LinkParams} from 'views/fields/link';
import FileUpload from 'helpers/file-upload';
import AttachmentInsertSourceFromHelper from 'helpers/misc/attachment-insert-from-source';
import {BaseViewSchema, FieldValidator} from 'views/fields/base';
import View from 'view';
import Model from 'model';
const logger = console;

export interface FileParams extends LinkParams {
    /**
     * Required.
     */
    required?: boolean;
    /**
     * Show preview.
     */
    showPreview?: boolean;
    /**
     * A preview size.
     */
    previewSize?: PreviewSize;
    /**
     * A list mode preview size.
     */
    listPreviewSize?: PreviewSize;
    /**
     * A source list.
     */
    sourceList?: string[];
    /**
     * Formats to accept.
     */
    accept?: string[];
    /**
     * A max file size (in Mb).
     */
    maxFileSize?: number;
    /**
     * Specifies which camera to use for capture of image data.
     *
     * @since 10.0.0
     */
    capture?: null | 'user' | 'environment';
}

export interface FileOptions extends LinkOptions {
    /**
     * @internal
     */
    previewSize?: PreviewSize
}

export type PreviewSize = 'x-small' | 'small' | 'medium' | 'large';

/**
 * A file field.
 */
class FileFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends FileOptions = FileOptions,
    P extends FileParams = FileParams,
> extends LinkFieldView<S, O, P> {

    readonly type: string = 'file'

    protected listTemplate = 'fields/file/list'
    protected listLinkTemplate = 'fields/file/list'
    protected detailTemplate = 'fields/file/detail'
    protected editTemplate = 'fields/file/edit'

    protected showPreview: boolean = false

    protected accept: string[] | null = null

    protected defaultType: string | null = null

    protected previewSize: PreviewSize = 'small'

    private previewTypeList: string[]

    private imageSizes: Record<string, [number, number]>

    validations: (FieldValidator | string)[] = [
        'ready',
        'required',
    ]

    searchTypeList: string[] = [
        'isNotEmpty',
        'isEmpty',
    ]

    private acceptAttribute: string

    private resizeIsBeingListened: boolean

    private isUploading: boolean = false

    private sourceList: string[]

    protected typeName: string

    private $attachment: JQuery

    protected data(): Record<string, any> {
        const data = {
            ...super.data(),
            id: this.model.get(this.idName),
            acceptAttribute: this.acceptAttribute,
            capture: this.params.capture,
        } as any;

        if (this.mode === this.MODE_EDIT) {
			logger.debug('>>> Entering data()');
            data.sourceList = this.sourceList;
        }

        data.valueIsSet = this.model.has(this.idName);

        return data;
    }

    showValidationMessage(msg: string, selector: string, view?: View) {
		logger.debug(`>>> Entering showValidationMessage(msg=${msg},selector=${selector},view=${view})`);
        const $label = this.$el.find('label');

        const title = $label.attr('title');
		logger.debug(`showValidationMessage(msg=${msg},selector=${selector},view=${view}): title → ${title}`);

        $label.attr('title', '');

        super.showValidationMessage(msg, selector, view);

        $label.attr('title', title);
		logger.debug(`<<< Exiting showValidationMessage(msg=${msg},selector=${selector},view=${view})`);
    }

    validateRequired(): boolean {
        if (!this.isRequired()) {
			logger.debug('>>> Entering validateRequired()');
			logger.debug('<<< Exiting validateRequired()');
            return false;
        }

        if (this.model.get(this.idName) == null) {
            const msg = this.translate('fieldIsRequired', 'messages')
                .replace('{field}', this.getLabelText());

			logger.debug(`validateRequired(): msg → ${msg}`);
            let $target: any;

            if (this.isUploading) {
                $target = this.$el.find('.gray-box');
            } else {
                $target = this.$el.find('.attachment-button label');
            }

            this.showValidationMessage(msg, $target);

            return true;
        }

        return false;
    }

    // noinspection JSUnusedGlobalSymbols
    validateReady(): boolean {
        if (this.isUploading) {
			logger.debug('>>> Entering validateReady()');
            const $target = this.$el.find('.gray-box');

            const msg = this.translate('fieldIsUploading', 'messages')
                .replace('{field}', this.getLabelText());

			logger.debug(`validateReady(): msg → ${msg}`);
			logger.debug('<<< Exiting validateReady()');
            this.showValidationMessage(msg, $target);

            return true;
        }

        return false;
    }

    protected setup() {
		logger.debug('>>> Entering setup()');
        this.addHandler('click', 'a.remove-attachment', (_e, target) => this.removeAttachmentHandler(target));
        this.addHandler('change', 'input.file', (_e, target) => this.handeInputChange(target as HTMLInputElement));
        this.addActionHandler('showImagePreview', (e) => this.showPreviewHandler(e))
        this.addActionHandler('insertFromSource', (_e, target) => this.insertFromSource(target.dataset.name as string));
        this.addHandler('keydown', 'label.attach-file-label', (e) => this.keydownAttachFileLabelHandler(e));

        this.nameName = this.name + 'Name';
        this.idName = this.name + 'Id';
        this.typeName = this.name + 'Type';
        this.foreignScope = 'Attachment';

        this.previewSize = this.options.previewSize || this.params.previewSize || this.previewSize;
		logger.debug(`setup(): this.nameName → ${this.nameName}`);

        this.previewTypeList = this.getMetadata().get(['app', 'image', 'previewFileTypeList']) || [];
		logger.debug(`setup(): this.idName → ${this.idName}`);
        this.imageSizes = this.getMetadata().get(['app', 'image', 'sizes']) || {};

        const sourceDefs = this.getMetadata().get(['clientDefs', 'Attachment', 'sourceDefs']) || {};
		logger.debug(`setup(): sourceDefs → ${sourceDefs}`);

        this.sourceList = Espo.Utils.clone(this.params.sourceList || []);
		logger.debug(`setup(): this.typeName → ${this.typeName}`);

        this.sourceList = this.sourceList
            .concat(
                this.getMetadata().get(['clientDefs', 'Attachment', 'generalSourceList']) || []
            )
            .filter((item, i, self) => {
                return self.indexOf(item) === i;
            })
            .filter(item => {
                const defs = sourceDefs[item] || {};
				logger.debug(`setup(): this.previewSize → ${this.previewSize}`);
				logger.debug(`setup(): this.sourceList → ${this.sourceList}`);

                if (defs.accessDataList) {
                    if (
                        !Espo.Utils.checkAccessDataList(
                            defs.accessDataList, this.getAcl(), this.getUser()
                        )
                    ) {
                        return false;
                    }
                }

                if (defs.configCheck) {
                    const arr = defs.configCheck.split('.');
					logger.debug(`setup(): arr → ${arr}`);

                    if (!this.getConfig().getByPath(arr)) {
                        return false;
                    }
                }

                return true;
            });

        if ('showPreview' in this.params) {
            this.showPreview = this.params.showPreview as boolean;
        }

		logger.debug(`setup(): this.showPreview → ${this.showPreview}`);
        if ('accept' in this.params) {
            this.accept = this.params.accept as string[];
        }

		logger.debug(`setup(): this.accept → ${this.accept}`);
        if (this.accept && this.accept.length) {
            this.acceptAttribute = this.accept.join(', ');
        }

        this.on('remove', () => {
            if (this.resizeIsBeingListened) {
                $(window).off('resize.' + this.cid);
            }
        });

        this.on('inline-edit-off', () => {
            this.isUploading = false;
        });
		logger.debug('<<< Exiting setup()');
    }

    private keydownAttachFileLabelHandler(e: Event) {
		logger.debug(`>>> Entering keydownAttachFileLabelHandler(e=${e})`);
        const key = Espo.Utils.getKeyFromKeyEvent(e as KeyboardEvent);

		logger.warn(`keydownAttachFileLabelHandler(e=${e}): key → ${key}`);
        if (key === 'Enter') {
            const input = this.element.querySelector<HTMLInputElement>('input.file');
			logger.debug(`keydownAttachFileLabelHandler(e=${e}): input → ${input}`);

            input?.click();
			logger.debug(`<<< Exiting keydownAttachFileLabelHandler(e=${e})`);
        }
    }

    private showPreviewHandler(e: MouseEvent) {
		logger.debug(`>>> Entering showPreviewHandler(e=${e})`);
        e.preventDefault();

        const id = this.model.get(this.idName);

        this.createView('preview', 'views/modals/image-preview', {
            id: id,
            model: this.model,
            name: this.model.get(this.nameName),
        }).then(view => {
            view.render();
        });
		logger.debug(`<<< Exiting showPreviewHandler(e=${e})`);
    }

    private handeInputChange(input: HTMLInputElement) {
		logger.debug(`>>> Entering handeInputChange(input=${input})`);
        const files = input.files;

        if (!files?.length) {
            return;
        }

        this.uploadFile(files[0]);

        input.value = '';
		logger.debug(`handeInputChange(input=${input}): input.value → ${input.value}`);

        // @todo Test.
        // @todo The same in multiple.

        // Note: Event listeners are not cloned.
        const newInput = input.cloneNode(true);
        input.replaceWith(newInput);
		logger.debug(`handeInputChange(input=${input}): newInput → ${newInput}`);
    }

    private removeAttachmentHandler(target: HTMLElement) {
		logger.debug(`>>> Entering removeAttachmentHandler(target=${target})`);
        const div = target.parentElement;

        this.deleteAttachment();

        div?.parentElement?.remove();

        const input = this.element.querySelector<HTMLInputElement>('input.file');
		logger.debug(`removeAttachmentHandler(target=${target}): input → ${input}`);

        if (input) {
            input.value = '';
			logger.debug(`removeAttachmentHandler(target=${target}): input.value → ${input.value}`);
        }

        setTimeout(() => this.focusOnUploadButton(), 10);
		logger.debug(`<<< Exiting removeAttachmentHandler(target=${target})`);
    }

    protected afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.mode === this.MODE_EDIT) {
            this.$attachment = this.$el.find('div.attachment');

            const name = this.model.get(this.nameName);
			logger.debug(`afterRender(): name → ${name}`);
            const type = this.model.get(this.typeName) || this.defaultType;
            const id = this.model.get(this.idName);
			logger.debug(`afterRender(): id → ${id}`);

            if (id) {
                this.addAttachmentBox(name, type, id);
            }

            this.$el.off('drop');
            this.$el.off('dragover');
            this.$el.off('dragleave');

            this.$el.on('drop', (e: any) => {
                e.preventDefault();
                e.stopPropagation();

                const event = e.originalEvent as DragEvent;

                if (
                    event.dataTransfer &&
                    event.dataTransfer.files &&
                    event.dataTransfer.files.length
                ) {
                    this.uploadFile(event.dataTransfer.files[0]);
                }
            });

            this.$el.on('dragover', (e: any) => {
                e.preventDefault();
            });

            this.$el.on('dragleave', (e: any) =>{
                e.preventDefault();
            });
        }

        if (this.mode === this.MODE_SEARCH) {
            const type = this.$el.find('select.search-type').val();
			logger.debug(`afterRender(): type → ${type}`);

            this.handleSearchType(type);
        }

        if (this.mode === this.MODE_DETAIL) {
            if (this.previewSize === 'large') {
                this.handleResize();
                this.resizeIsBeingListened = true;

				logger.debug(`afterRender(): this.resizeIsBeingListened → ${this.resizeIsBeingListened}`);
                $(window).on('resize.' + this.cid, () => {
                    this.handleResize();
                });
				logger.debug('<<< Exiting afterRender()');
            }
        }
    }

    focusOnInlineEdit() {
		logger.debug('>>> Entering focusOnInlineEdit()');
        this.focusOnUploadButton();
		logger.debug('<<< Exiting focusOnInlineEdit()');
    }

    focusOnUploadButton() {
		logger.debug('>>> Entering focusOnUploadButton()');
        const $element = this.$el.find('.attach-file-label');

        if ($element.length) {
            $element.focus();
			logger.debug('<<< Exiting focusOnUploadButton()');
        }
    }

    handleResize() {
		logger.debug('>>> Entering handleResize()');
        const width = this.$el.width();

		logger.debug(`handleResize(): width → ${width}`);
        this.$el.find('img.image-preview').css('maxWidth', width + 'px');
		logger.debug('<<< Exiting handleResize()');
    }

    protected getDetailPreview(name: string, type: string, id: string): string {
        if (!this.previewTypeList.includes(type)) {
			logger.debug(`>>> Entering getDetailPreview(name=${name},type=${type},id=${id})`);
			logger.debug(`<<< Exiting getDetailPreview(name=${name},type=${type},id=${id})`);
            return name;
        }

        let previewSize = this.previewSize;
		logger.debug(`getDetailPreview(name=${name},type=${type},id=${id}): previewSize → ${previewSize}`);

        if (this.isListMode()) {
            previewSize = this.params.listPreviewSize || 'small';
        }

        const src = this.getBasePath() + '?entryPoint=image&size=' + previewSize + '&id=' + id;
		logger.debug(`getDetailPreview(name=${name},type=${type},id=${id}): src → ${src}`);

        let maxHeight: number | string = (this.imageSizes[previewSize] || {})[1];

        if (this.isListMode() && !this.params.listPreviewSize) {
            maxHeight =  '';
        }

        // noinspection HtmlRequiredAltAttribute,RequiredAttributes
        const $img = $('<img>')
            .attr('src', src)
            .attr('alt', name)
            .addClass('image-preview')
            .css({
                maxWidth: (this.imageSizes[previewSize] || {})[0],
                maxHeight: maxHeight,
            });

        if (this.mode === this.MODE_LIST_LINK) {
            const link = `#${this.model.entityType}/view/${this.model.id}`;

            return $('<a>')
                .attr('href', link)
                .append($img)
                .get(0)
                ?.outerHTML as string;
        }

        return $('<a>')
            .attr('data-action', 'showImagePreview')
            .attr('data-id', id)
            .attr('title', name)
            .attr('href', this.getImageUrl(id))
            .append($img)
            .get(0)
            ?.outerHTML as string;
    }

    protected getEditPreview(name: string, type: string, id: string): string | null {
        if (!this.previewTypeList.includes(type)) {
			logger.debug(`>>> Entering getEditPreview(name=${name},type=${type},id=${id})`);
		logger.debug(`<<< Exiting getEditPreview(name=${name},type=${type},id=${id})`);
            return null;
        }

        // noinspection HtmlRequiredAltAttribute,RequiredAttributes
        return $('<img>')
            .attr('src', this.getImageUrl(id, 'small'))
            .attr('title', name)
            .attr('alt', name)
            .attr('draggable', 'false')
            .css({
                maxWidth: (this.imageSizes[this.previewSize] || {})[0],
                maxHeight: (this.imageSizes[this.previewSize] || {})[1],
            })
            .get(0)
            ?.outerHTML as string;
    }

    protected getValueForDisplay(): any {
        if (! (this.isDetailMode() || this.isListMode())) {
			logger.debug('>>> Entering getValueForDisplay()');
			logger.debug('<<< Exiting getValueForDisplay()');
            return '';
        }

        const name = this.model.get(this.nameName);
		logger.debug(`getValueForDisplay(): name → ${name}`);
        const type = this.model.get(this.typeName) || this.defaultType;
		logger.debug(`getValueForDisplay(): type → ${type}`);
        const id = this.model.get(this.idName);
		logger.debug(`getValueForDisplay(): id → ${id}`);

        if (!id) {
            return false;
        }

        if (this.showPreview && ~this.previewTypeList.indexOf(type)) {
            let className = '';

            if (this.isListMode() && this.params.listPreviewSize) {
                className += 'no-shrink';
            }

            const $item = $('<div>')
                .addClass('attachment-preview')
                .addClass(className)
                .append(
                    this.getDetailPreview(name, type, id)
                );

            let containerClassName = 'attachment-block-container';

            if (this.previewSize === 'large') {
                containerClassName += ' attachment-block-container-large';
            }

            if (this.previewSize === 'small') {
                containerClassName += ' attachment-block-container-small';
            }

            return $('<div>')
                .addClass(containerClassName)
                .append(
                    $('<div>')
                        .addClass('attachment-block attachment-block-preview')
                        .append($item)
                )
                .get(0)?.outerHTML as string;
        }

        const container = document.createElement('div');
		logger.debug(`getValueForDisplay(): container → ${container}`);
        container.classList.add('attachment-block');

        container.append(
            (() => {
                const span = document.createElement('span');
				logger.debug(`getValueForDisplay(): span → ${span}`);
                span.classList.add('fas', 'fa-paperclip', 'text-soft', 'small');

                return span;
            })(),
            (() => {
                const a = document.createElement('a');
				logger.debug(`getValueForDisplay(): a → ${a}`);
                a.target = '_blank';
                a.textContent = name;
				logger.debug(`getValueForDisplay(): a.target → ${a.target}`);
				logger.debug(`getValueForDisplay(): a.textContent → ${a.textContent}`);
                a.href = this.getDownloadUrl(id);

                return a;
            })(),
        );

        return container.outerHTML;
    }

    protected getImageUrl(id: string, size?: string): string {
        let url = this.getBasePath() + '?entryPoint=image&id=' + id;
		logger.debug(`getImageUrl(id=${id},size=${size}): url → ${url}`);

        if (size) {
			logger.debug(`>>> Entering getImageUrl(id=${id},size=${size})`);
			logger.debug(`<<< Exiting getImageUrl(id=${id},size=${size})`);
            url += '&size=' + size;
        }

        if (this.getUser().get('portalId')) {
            url += '&portalId=' + this.getUser().get('portalId');
        }

        return url;
    }

    protected getDownloadUrl(id: string): string {
        let url = `${this.getBasePath()}?entryPoint=download&id=${id}`;
		logger.debug(`getDownloadUrl(id=${id}): url → ${url}`);

        if (this.getUser().get('portalId')) {
			logger.debug(`>>> Entering getDownloadUrl(id=${id})`);
			logger.debug(`<<< Exiting getDownloadUrl(id=${id})`);
            url += '&portalId=' + this.getUser().get('portalId');
        }

        return url;
    }

    private deleteAttachment() {
		logger.debug('>>> Entering deleteAttachment()');
        const id = this.model.get(this.idName);

		logger.debug(`deleteAttachment(): id → ${id}`);
        const o = {} as any;

        o[this.idName] = null;
        o[this.nameName] = null;

        this.model.setMultiple(o);

        this.$attachment.empty();

        if (!id || !this.model.isNew()) {
            return;
        }

        this.getModelFactory().create('Attachment').then(attachment => {
            attachment.id = id;
			logger.debug(`deleteAttachment(): attachment.id → ${attachment.id}`);
            attachment.destroy();
        });
		logger.debug('<<< Exiting deleteAttachment()');
    }

    protected setAttachment(attachment: Model, ui?: boolean) {
		logger.debug(`>>> Entering setAttachment(attachment=${attachment},ui=${ui})`);
        const attributes = {} as Record<string, any>;

        attributes[this.idName] = attachment.id;
        attributes[this.nameName] = attachment.get('name');

        this.model.setMultiple(attributes, {ui: ui});
		logger.debug(`<<< Exiting setAttachment(attachment=${attachment},ui=${ui})`);
    }

    protected getMaxFileSize(): number {
        let maxFileSize = this.params.maxFileSize || 0;

        const noChunk = !this.getConfig().get('attachmentUploadChunkSize');
		logger.debug(`getMaxFileSize(): noChunk → ${noChunk}`);
        const attachmentUploadMaxSize = this.getConfig().get('attachmentUploadMaxSize') || 0;
		logger.debug(`getMaxFileSize(): attachmentUploadMaxSize → ${attachmentUploadMaxSize}`);
        const appMaxUploadSize = this.getHelper().getAppParam('maxUploadSize') || 0;
		logger.debug(`getMaxFileSize(): appMaxUploadSize → ${appMaxUploadSize}`);

        if (!maxFileSize || maxFileSize > attachmentUploadMaxSize) {
			logger.debug('>>> Entering getMaxFileSize()');
			logger.debug('<<< Exiting getMaxFileSize()');
            maxFileSize = attachmentUploadMaxSize;
        }

        if (noChunk && maxFileSize > appMaxUploadSize) {
            maxFileSize = appMaxUploadSize;
        }

        return maxFileSize;
    }

    protected uploadFile(file: File) {
		logger.debug(`>>> Entering uploadFile(file=${file})`);
        let isCanceled = false;

		logger.debug(`uploadFile(file=${file}): isCanceled → ${isCanceled}`);
        let exceedsMaxFileSize = false;
		logger.debug(`uploadFile(file=${file}): exceedsMaxFileSize → ${exceedsMaxFileSize}`);

        const maxFileSize = this.getMaxFileSize();
		logger.debug(`uploadFile(file=${file}): maxFileSize → ${maxFileSize}`);

        if (maxFileSize && file.size > maxFileSize * 1024 * 1024) {
            exceedsMaxFileSize = true;
        }

        if (exceedsMaxFileSize) {
            const msg = this.translate('fieldMaxFileSizeError', 'messages')
                .replace('{field}', this.getLabelText())
                .replace('{max}', maxFileSize.toString());

            this.showValidationMessage(msg, '.attachment-button label');

            return;
        }

        this.isUploading = true;

		logger.debug(`uploadFile(file=${file}): this.isUploading → ${this.isUploading}`);
        const uploadHelper = new FileUpload();
		logger.debug(`uploadFile(file=${file}): uploadHelper → ${uploadHelper}`);

        this.getModelFactory().create('Attachment').then(attachment => {
            const $attachmentBox = this.addAttachmentBox(file.name, file.type);

            const $uploadingMsg = $attachmentBox.parent().find('.uploading-message');

            this.$el.find('.attachment-button').addClass('hidden');

            const mediator: {isCanceled?: boolean} = {};

            $attachmentBox.find('.remove-attachment').on('click.uploading', () => {
                isCanceled = true;
                this.isUploading = false;

                this.$el.find('.attachment-button').removeClass('hidden');
                this.$el.find('input.file').val(null);

                mediator.isCanceled = true;
            });

            attachment.set('role', 'Attachment');
            attachment.set('relatedType', this.model.entityType);
            attachment.set('field', this.name);

            this.handleUploadingFile(file).then(file => {
                uploadHelper
                    .upload(file, attachment, {
                        afterChunkUpload: (size: number) => {
                            const msg = Math.floor((size / file.size) * 100) + '%';

                            $uploadingMsg.html(msg);
                        },
                        afterAttachmentSave: (attachment: Model) => {
                            $attachmentBox.attr('data-id', attachment.id);
                        },
                        mediator: mediator,
                    })
                    .then(() => {
                        if (isCanceled) {
                            return;
                        }

                        if (!this.isUploading) {
                            return;
                        }

                        this.setAttachment(attachment, true);

                        $attachmentBox.trigger('ready');

                        this.isUploading = false;

                        setTimeout(() => {
                            if (
                                document.activeElement &&
                                document.activeElement.tagName !== 'BODY'
                            ) {
                                return;
                            }

                            const $a = this.$el.find('.preview a');
                            $a.focus();
                        }, 50);
                    })
                    .catch(() => {
                        if (mediator.isCanceled) {
							logger.error(`Exception in uploadFile(file=${file}): (no error binding)`);
                            return;
                        }

                        $attachmentBox.remove();

                        this.$el.find('.uploading-message').remove();
                        this.$el.find('.attachment-button').removeClass('hidden');

                        this.isUploading = false;
                    });
            });
        });
    }

    protected handleUploadingFile(file: File): Promise<File> {
		logger.debug(`>>> Entering handleUploadingFile(file=${file})`);
		logger.debug(`<<< Exiting handleUploadingFile(file=${file})`);
        return new Promise(resolve => resolve(file));
    }

    private getBoxPreviewHtml(name: string, type: string, id?: string) {
		logger.debug(`>>> Entering getBoxPreviewHtml(name=${name},type=${type},id=${id})`);
        const $text = $('<span>').text(name);

        if (!id) {
            return $text.get(0)?.outerHTML as string;
        }

        if (this.showPreview) {
            const html = this.getEditPreview(name, type, id);
			logger.debug(`getBoxPreviewHtml(name=${name},type=${type},id=${id}): html → ${html}`);

            if (html) {
                return html;
            }
        }

        const url = this.getBasePath() + '?entryPoint=download&id=' + id;

		logger.debug(`getBoxPreviewHtml(name=${name},type=${type},id=${id}): url → ${url}`);
		logger.debug(`<<< Exiting getBoxPreviewHtml(name=${name},type=${type},id=${id})`);
        return $('<a>')
            .attr('href', url)
            .attr('target', '_BLANK')
            .text(name)
            .get(0)?.outerHTML as string;
    }

    private addAttachmentBox(name: string, type: string, id?: string): JQuery {
        this.$attachment.empty();

        const $remove = $('<a>')
            .attr('role', 'button')
            .attr('tabindex', '0')
            .addClass('remove-attachment pull-right')
            .append(
                $('<span>').addClass('fas fa-times')
            );

        const previewHtml = this.getBoxPreviewHtml(name, type, id);

        const $att = $('<div>')
            .addClass('gray-box')
            .append($remove)
            .append(
                $('<span>')
                    .addClass('preview')
                    .append($(previewHtml))
            );

        const $container = $('<div>').append($att);

        this.$attachment.append($container);

        if (id) {
			logger.debug(`>>> Entering addAttachmentBox(name=${name},type=${type},id=${id})`);
			logger.debug(`<<< Exiting addAttachmentBox(name=${name},type=${type},id=${id})`);
            return $att;
        }

        const $loading = $('<span>')
            .addClass('small uploading-message')
            .text(this.translate('Uploading...'));

        $container.append($loading);

        $att.on('ready', () => {
            const id = this.model.get(this.idName);
			logger.debug(`addAttachmentBox(name=${name},type=${type},id=${id}): id → ${id}`);

            const previewHtml = this.getBoxPreviewHtml(name, type, id);
			logger.debug(`addAttachmentBox(name=${name},type=${type},id=${id}): previewHtml → ${previewHtml}`);

            $att.find('.preview').html(previewHtml);

            $loading.html(this.translate('Ready'));

            if ($att.find('.preview').find('img').length) {
                $loading.remove();
            }
        });

        return $att;
    }

    private insertFromSource(source: string) {
		logger.debug(`>>> Entering insertFromSource(source=${source})`);
        const helper = new AttachmentInsertSourceFromHelper(this);

        helper.insert({
            source: source,
            onInsert: models => {
                models.forEach(model => this.setAttachment(model));
            },
        });
		logger.debug(`<<< Exiting insertFromSource(source=${source})`);
    }

    fetch(): Record<string, unknown> {
		logger.debug('>>> Entering fetch()');
		const _start_fetch = Date.now();
		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        const data = {} as any;

        data[this.idName] = this.model.get(this.idName);

		logger.debug('<<< Exiting fetch()');
        return data;
    }
}

export default FileFieldView;
