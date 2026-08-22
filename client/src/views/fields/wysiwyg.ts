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

import TextFieldView from 'views/fields/text';
import {init as initSummernoteCustom} from 'helpers/misc/summernote-custom';
import {BaseOptions, BaseParams, BaseViewSchema} from 'views/fields/base';
import Model from 'model';
import Ui from 'ui';
import Utils from 'utils';
const logger = console;

let summernote: any;

/**
 * Parameters.
 */
interface WysiwygParams extends BaseParams {
    /**
     * Required.
     */
    required?: boolean;
    /**
     * A max length.
     */
    maxLength?: number;
    /**
     * A height in pixels.
     */
    height?: number;
    /**
     * A min height in pixels.
     */
    minHeight?: number;
    /**
     * Use iframe.
     */
    useIframe?: boolean;
    /**
     * A custom toolbar.
     *
     * @internal
     */
    toolbar?: unknown[];
    /**
     * An attachment field name.
     */
    attachmentField?: string;
}

/**
 * Options.
 */
export interface WysiwygOptions extends BaseOptions {}

/**
 * A wysiwyg field.
 *
 */
class WysiwygFieldView <
    S extends BaseViewSchema = BaseViewSchema,
    O extends WysiwygOptions = WysiwygOptions,
    P extends WysiwygParams = WysiwygParams,
> extends TextFieldView<S, O, P> {

    readonly type: string = 'wysiwyg'

    protected listTemplate = 'fields/wysiwyg/detail'
    protected detailTemplate = 'fields/wysiwyg/detail'
    protected editTemplate = 'fields/wysiwyg/edit'

    protected height: number = 250

    protected readonly rowsDefault: number = 10000

    protected readonly fallbackBodySideMargin: number = 5

    protected readonly fallbackBodyTopMargin: number = 4

    protected seeMoreDisabled: boolean = true

    protected fetchEmptyValueAsNull: boolean = true

    protected validationElementSelector: string = '.note-editor'

    protected htmlPurificationDisabled: boolean = false

    protected htmlPurificationForEditDisabled: boolean = false

    protected tableClassName: string = 'table table-bordered'

    protected noStylesheet: boolean = false

    protected useIframe: boolean = false

    protected handlebars: boolean = false

    /**
     * @internal
     */
    protected toolbar: any[]

    protected hasBodyPlainField: boolean = false

    private minHeight: number

    private $noteEditor: JQuery | null
    private $scrollable: JQuery
    private $toolbar: JQuery
    private $area: JQuery

    private lastHtmlValue: string

    private buttons: any

    private $summernote: JQuery

    private summernoteIsInitialized: boolean

    protected setup() {
		logger.debug('>>> Entering setup()');
        this.addHandler('click', '.note-editable', () => {
            this.fixPopovers();
        });

        this.addHandler('focus', '.note-editable', () => {
            this.$noteEditor?.addClass('in-focus');
        });

        this.addHandler('blur', '.note-editable', () => {
            this.$noteEditor?.removeClass('in-focus');
        });

        super.setup();
        this.loadSummernote();

        if ('height' in this.params) {
            this.height = this.params.height as number;
        }

		logger.debug(`setup(): this.height → ${this.height}`);
        if ('minHeight' in this.params) {
            this.minHeight = this.params.minHeight as number;
        }

		logger.debug(`setup(): this.minHeight → ${this.minHeight}`);
        this.useIframe = this.params.useIframe || this.useIframe;

		logger.debug(`setup(): this.useIframe → ${this.useIframe}`);
        this.setupToolbar();
        this.setupIsHtml();

        this.once('remove', () => this.destroySummernote());
        this.on('inline-edit-off', () => this.destroySummernote());
        this.on('render', () => this.destroySummernote());

        this.once('remove', () => {
            $(window).off(`resize.${this.cid}`);

            if (this.$scrollable) {
                this.$scrollable.off(`scroll.${this.cid}-edit`);
				logger.debug('<<< Exiting setup()');
            }
        });
    }

    private loadSummernote() {
		logger.debug('>>> Entering loadSummernote()');
        this.wait(
            Espo.loader.requirePromise('lib!summernote')
                .then(() => {
                    summernote = ($ as any).summernote;

                    // @ts-ignore
                    if (!summernote.options || 'espoImage' in summernote.options) {
                        return;
                    }

                    this.initEspoPlugin();
                })
        );
		logger.debug('<<< Exiting loadSummernote()');
    }

    protected setupIsHtml() {
		logger.debug('>>> Entering setupIsHtml()');
        if (!this.hasBodyPlainField) {
            return;
        }

        this.model.onChange({
            owner: this,
            attributes: ['isHtml'],
            callback: o => {
                if (o.ui && this.isEditMode()) {
                    if (!this.isRendered()) {
                        return;
                    }

                    if (this.isHtml()) {
                        let value = this.plainToHtml(this.model.get(this.name));

                        if (
                            this.lastHtmlValue &&
                            this.model.get(this.name) === this.htmlToPlain(this.lastHtmlValue)
                        ) {
                            value = this.lastHtmlValue;
                        }

                        this.model.set(this.name, value, {skipReRender: true});
                        this.enableWysiwygMode();

                        return;
                    }

                    this.lastHtmlValue = this.model.get(this.name);
                    const value = this.htmlToPlain(this.model.get(this.name));

					logger.debug(`setupIsHtml(): value → ${value}`);
                    this.disableWysiwygMode();
                    this.model.set(this.name, value);

                    return;
                }

                if (this.isDetailMode() && this.isRendered()) {
                    this.reRender();
                }
            },
        });
		logger.debug('<<< Exiting setupIsHtml()');
    }

    protected data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.useIframe = this.useIframe;
		logger.debug(`data(): data.useIframe → ${data.useIframe}`);
        data.isPlain = !this.isHtml();

        data.isNone = !data.isNotEmpty && data.valueIsSet && this.isDetailMode();

        // noinspection JSValidateTypes
		logger.debug('<<< Exiting data()');
        return data;
    }

    protected setupToolbar() {
		logger.debug('>>> Entering setupToolbar()');
        this.buttons = {};

        const codeviewName = this.getConfig().get('wysiwygCodeEditorDisabled') ?
            'codeview' : 'aceCodeview';
			logger.debug(`setupToolbar(): codeviewName → ${codeviewName}`);
			logger.debug(`setupToolbar(): this.buttons → ${this.buttons}`);

        this.toolbar = this.params.toolbar || this.toolbar || [
            ['style', ['style']],
            ['style', ['bold', 'italic', 'underline', 'clear']],
            ['fontsize', ['fontsize']],
            ['color', ['color']],
            ['para', ['ul', 'ol', 'paragraph']],
            ['height', ['height']],
            ['table', ['espoTable', 'espoLink', 'espoImage', 'hr']],
            ['misc', [codeviewName, 'fullscreen']],
        ];
		logger.debug(`setupToolbar(): this.toolbar → ${this.toolbar}`);

        if (this.params.toolbar) {
            return;
        }

        if (!this.params.attachmentField) {
            return;
        }

        this.toolbar.push(['attachment', ['attachment']]);

        this.buttons['attachment'] = () => {
            const ui = summernote.ui;

            const button = ui.button({
                contents: '<i class="fas fa-paperclip"></i>',
                tooltip: this.translate('Attach File'),
                click: () => {
                    this.attachFile();
                }
            });

		logger.debug('<<< Exiting setupToolbar()');
            return button.render();
        };
    }

    protected isHtml(): boolean {
        if (!this.hasBodyPlainField) {
			logger.debug('>>> Entering isHtml()');
		logger.debug('<<< Exiting isHtml()');
            return true;
        }

        return !this.model.has('isHtml') || this.model.get('isHtml');
    }

    private fixPopovers() {
		logger.debug('>>> Entering fixPopovers()');
        $('body > .note-popover').removeClass('hidden');
		logger.debug('<<< Exiting fixPopovers()');
    }

    protected getValueForDisplay(): any {
        if (!this.isReadMode() && this.isHtml()) {
			logger.debug('>>> Entering getValueForDisplay()');
			logger.debug('<<< Exiting getValueForDisplay()');
            return undefined;
        }

        const value = super.getValueForDisplay();
		logger.debug(`getValueForDisplay(): value → ${value}`);

        if (!this.isHtml()) {
            return value;
        }

        return this.sanitizeHtml(value);
    }

    protected sanitizeHtml(value: string): string {
        if (!value) {
			logger.debug(`>>> Entering sanitizeHtml(value=${value})`);
			logger.debug(`<<< Exiting sanitizeHtml(value=${value})`);
            return '';
        }

        if (this.htmlPurificationDisabled) {
            return this.sanitizeHtmlLight(value);
        }

        value = this.getHelper().sanitizeHtml(value);

        if (this.isEditMode()) {
            // Trick to handle the issue that attributes are re-ordered.
            value = this.getHelper().sanitizeHtml(value);
        }

		logger.debug(`sanitizeHtml(value=${value}): value → ${value}`);
        return value;
    }

    private sanitizeHtmlLight(value: string): string {
	logger.debug(`>>> Entering sanitizeHtmlLight(value=${value})`);
	logger.debug(`<<< Exiting sanitizeHtmlLight(value=${value})`);
       return this.getHelper().moderateSanitizeHtml(value);
    }

    protected getValueForEdit(): string {
        const value = this.model.get(this.name) || '';
		logger.debug(`getValueForEdit(): value → ${value}`);

        if (this.htmlPurificationForEditDisabled) {
			logger.debug('>>> Entering getValueForEdit()');
		logger.debug('<<< Exiting getValueForEdit()');
            return this.sanitizeHtmlLight(value);
        }

        return this.sanitizeHtml(value);
    }

    protected afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.isEditMode()) {
            this.$summernote = this.$el.find('.summernote');
        }

        const language = this.getConfig().get('language');
		logger.debug(`afterRender(): language → ${language}`);

        if (!(language in summernote.lang)) {
            summernote.lang[language] = this.getLanguage().translate('summernote', 'sets');
        }

        if (this.isEditMode()) {
            if (this.isHtml()) {
                this.enableWysiwygMode();
            } else {
                this.$element?.removeClass('hidden');
            }

            if (this.params.attachmentField && this.isInlineEditMode()) {
                this.$el.find('.note-attachment').addClass('hidden');
            }
        }

        if (this.isReadMode()) {
            this.renderDetail();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    protected renderDetail() {
		logger.debug('>>> Entering renderDetail()');
        if (!this.isHtml()) {
            this.$el.find('.plain').removeClass('hidden');

            return;
        }

        if (!this.useIframe) {
            this.$element = this.$el.find('.html-container');

            return;
        }

        this.$el.find('iframe').removeClass('hidden');

        const $iframe = this.$el.find('iframe');

        const iframeElement = ($iframe.get(0) as HTMLIFrameElement);
		logger.debug(`renderDetail(): iframeElement → ${iframeElement}`);

        iframeElement.setAttribute('sandbox', '');

        if (!iframeElement || !iframeElement.contentWindow) {
            return;
        }

        $iframe.on('load', () => {
            $iframe.contents().find('a').attr('target', '_blank');
        });

        const documentElement = iframeElement.contentWindow.document;

        let bodyHtml = this.getValueForIframe();
		logger.debug(`renderDetail(): bodyHtml → ${bodyHtml}`);

        const useFallbackStylesheet = this.getThemeManager().getParam('isDark') && this.htmlHasColors(bodyHtml);
        const addFallbackClass = this.getThemeManager().getParam('isDark') &&
            (this.htmlHasColors(bodyHtml) || this.noStylesheet);
			logger.debug(`renderDetail(): useFallbackStylesheet → ${useFallbackStylesheet}`);
			logger.debug(`renderDetail(): addFallbackClass → ${addFallbackClass}`);

        const $iframeContainer = $iframe.parent();

        addFallbackClass ?
            $iframeContainer.addClass('fallback') :
            $iframeContainer.removeClass('fallback');

        if (!this.noStylesheet) {
            const linkElement = iframeElement.contentWindow.document.createElement('link');
			logger.debug(`renderDetail(): linkElement → ${linkElement}`);

            linkElement.type = 'text/css';
			logger.debug(`renderDetail(): linkElement.type → ${linkElement.type}`);
            linkElement.rel = 'stylesheet';
            linkElement.href = this.getBasePath() + (
                useFallbackStylesheet ?
                    this.getThemeManager().getIframeFallbackStylesheet() :
                    this.getThemeManager().getIframeStylesheet()
            );
			logger.debug(`renderDetail(): linkElement.rel → ${linkElement.rel}`);

            bodyHtml = linkElement.outerHTML + bodyHtml;
        }

        let headHtml = '';
		logger.debug(`renderDetail(): headHtml → ${headHtml}`);

        if (this.noStylesheet) {
            const styleElement = documentElement.createElement('style');
			logger.debug(`renderDetail(): styleElement → ${styleElement}`);

            styleElement.textContent = `\ntable.bordered, table.bordered td, table.bordered th {border: 1px solid;}\n`;
			logger.debug(`renderDetail(): styleElement.textContent → ${styleElement.textContent}`);

            headHtml = styleElement.outerHTML;
        }

        // noinspection HtmlRequiredTitleElement
        const direction = this.getThemeManager().getDirection();
		logger.debug(`renderDetail(): direction → ${direction}`);
        const documentHtml = `<html dir="${direction}"><head>${headHtml}</head><body>${bodyHtml}</body></html>`
		logger.debug(`renderDetail(): documentHtml → ${documentHtml}`);

        // @ts-ignore
        documentElement.write(documentHtml);
        documentElement.close();

        const $body = $iframe.contents().find('html body');

        $body.find('img').each((_i: any, img: HTMLElement) => {
            const $img = $(img);

            if ($img.css('max-width') !== 'none') {
                return;
            }

            $img.css('max-width', '100%');
        });

        const $document = $(documentElement);

        // Make dropdowns closed.
        $document.on('click', () => {
            const event = new MouseEvent('click', {
                bubbles: true,
            });

            $iframe[0].dispatchEvent(event);
        });

        // Make notifications & global-search popup closed.
        $document.on('mouseup', () => {
            const event = new MouseEvent('mouseup', {
                bubbles: true,
            });

            $iframe[0].dispatchEvent(event);
        });

        // Make shortcuts working.
        $document.on('keydown', e => {
            const originalEvent = e.originalEvent as KeyboardEvent;

            const event = new KeyboardEvent('keydown', {
                bubbles: true,
                code: originalEvent.code,
                ctrlKey: originalEvent.ctrlKey,
                metaKey: originalEvent.metaKey,
                altKey: originalEvent.altKey,
            });

			logger.debug(`renderDetail(): event → ${event}`);
            $iframe[0].dispatchEvent(event);
        });

        const processWidth = function () {
			logger.debug('>>> Entering processWidth()');
            const bodyElement = $body.get(0);

			logger.debug(`processWidth(): bodyElement → ${bodyElement}`);
            if (bodyElement) {
                if (bodyElement.clientWidth !== iframeElement.scrollWidth) {
                    iframeElement.style.height = (iframeElement.scrollHeight + 20) + 'px';
					logger.debug('<<< Exiting processWidth()');
                }
            }
        };

        if (useFallbackStylesheet) {
            $iframeContainer.css({
                paddingLeft: this.fallbackBodySideMargin + 'px',
                paddingRight: this.fallbackBodySideMargin + 'px',
                paddingTop: this.fallbackBodyTopMargin + 'px',
            });
        }

        const increaseHeightStep = 10;

        const processIncreaseHeight = function (iteration?: number, previousDiff?: number) {
			logger.debug(`>>> Entering processIncreaseHeight(iteration=${iteration},previousDiff=${previousDiff})`);
            $body.css('height', '');

            iteration = iteration || 0;

            if (iteration > 200) {
                return;
            }

            iteration ++;

            const diff = ($document.height() as number) - iframeElement.scrollHeight;
			logger.debug(`processIncreaseHeight(iteration=${iteration},previousDiff=${previousDiff}): diff → ${diff}`);

            if (typeof previousDiff !== 'undefined') {
                if (diff === previousDiff) {
                    $body.css('height', (iframeElement.clientHeight - increaseHeightStep) + 'px');
                    processWidth();

                    return;
                }
            }

            if (diff) {
                const height = iframeElement.scrollHeight + increaseHeightStep;

                iframeElement.style.height = height + 'px';
                processIncreaseHeight(iteration, diff);
            } else {
                processWidth();
            }
			logger.debug(`<<< Exiting processIncreaseHeight(iteration=${iteration},previousDiff=${previousDiff})`);
        };

        const processBg = () => {
			logger.debug('>>> Entering processBg()');
            const color = iframeElement.contentWindow
                ?.getComputedStyle($body.get(0)).backgroundColor;

            $iframeContainer.css({
                backgroundColor: color,
            });
			logger.debug('<<< Exiting processBg()');
        };

        const processHeight = function (isOnLoad?: boolean) {
			logger.debug(`>>> Entering processHeight(isOnLoad=${isOnLoad})`);
            if (!isOnLoad) {
                $iframe.css({
                    overflowY: 'hidden',
                    overflowX: 'hidden',
                });

                iframeElement.style.height = '0px';
            } else if (iframeElement.scrollHeight >= ($document.height() as number)) {
                return;
            }

            const $body = $iframe.contents().find('html body');
            let height = $body.height();
			logger.debug(`processHeight(isOnLoad=${isOnLoad}): height → ${height}`);

            if (height === 0) {
                height = $body.children().height() + 100;
            }

            iframeElement.style.height = height + 'px';

            processIncreaseHeight();

            if (!isOnLoad) {
                $iframe.css({
                    overflowY: 'hidden',
                    overflowX: 'scroll',
                });
            }
			logger.debug(`<<< Exiting processHeight(isOnLoad=${isOnLoad})`);
        };

        $iframe.css({
            visibility: 'hidden'
        });

        setTimeout(() => {
            processHeight();

            $iframe.css({
                visibility: 'visible',
            });

            $iframe.on('load', () => {
                processHeight(true);

                if (useFallbackStylesheet && !this.noStylesheet) {
                    processBg();
                }
            });
        }, 40);

        if (!this.model.get(this.name)) {
            $iframe.addClass('hidden');
        }

        let windowWidth = $(window).width();
		logger.debug(`renderDetail(): windowWidth → ${windowWidth}`);

        $(window).off('resize.' + this.cid);
        $(window).on('resize.' + this.cid, () => {
            if ($(window).width() !== windowWidth) {
                processHeight();
                windowWidth = $(window).width();
            }
        });
		logger.debug('<<< Exiting renderDetail()');
    }

    protected getValueForIframe(): string {
		logger.debug('>>> Entering getValueForIframe()');
		logger.debug('<<< Exiting getValueForIframe()');
        return this.sanitizeHtml(this.model.get(this.name) || '');
    }

    protected enableWysiwygMode() {
		logger.debug('>>> Entering enableWysiwygMode()');
        if (!this.$element) {
            return;
        }

        this.$element?.addClass('hidden');
        this.$summernote.removeClass('hidden');

        const contents = this.getValueForEdit();
		logger.debug(`enableWysiwygMode(): contents → ${contents}`);

        this.$summernote.html(contents);

        // The same sanitizing in the email body field.
        this.$summernote.find('style').remove();
        this.$summernote.find('link[ref="stylesheet"]').remove();

        const keyMap = Utils.cloneDeep(summernote.options.keyMap);
		logger.debug(`enableWysiwygMode(): keyMap → ${keyMap}`);

        keyMap.pc['CTRL+K'] = 'espoLink.show';
        keyMap.mac['CMD+K'] = 'espoLink.show';
        keyMap.pc['CTRL+DELETE'] = 'removeFormat';
        keyMap.mac['CMD+DELETE']  = 'removeFormat';

        delete keyMap.pc['CTRL+ENTER'];
        delete keyMap.mac['CMD+ENTER'];
        delete keyMap.pc['CTRL+BACKSLASH'];
        delete keyMap.mac['CMD+BACKSLASH'];

        const toolbar = this.toolbar;

        let lastChangeKeydown = Date.now();
		logger.debug(`enableWysiwygMode(): lastChangeKeydown → ${lastChangeKeydown}`);
        const changeKeydownInterval = this.changeInterval * 1000;

        // noinspection JSUnusedGlobalSymbols
        const options = {
            handlebars: this.handlebars,
            prettifyHtml: false, // should not be true
            disableResizeEditor: true,
            isDark: this.getThemeManager().getParam('isDark'),
            espoView: this,
            lang: this.getConfig().get('language'),
            keyMap: keyMap,
            callbacks: {
                onImageUpload: (files: File[]) => {
                    const file = files[0];

                    Ui.notify(this.translate('Uploading...'));

                    this.uploadInlineAttachment(file)
                        .then(attachment => {
                            const url = '?entryPoint=attachment&id=' + attachment.id;
                            // @ts-ignore
                            this.$summernote.summernote('insertImage', url);

                            Ui.notify();
                        });
                },
                onBlur: () => {
                    this.trigger('change');
                },
                onKeydown: () => {
                    if (Date.now() - lastChangeKeydown > changeKeydownInterval) {
                        this.trigger('change');
                        lastChangeKeydown = Date.now();
                    }
                },
            },
            onCreateLink(link: string) {
				logger.debug(`>>> Entering onCreateLink(link=${link})`);
				logger.debug(`<<< Exiting onCreateLink(link=${link})`);
                return link;
            },
            toolbar: toolbar,
            buttons: this.buttons,
            dialogsInBody: this.$el,
            codeviewFilter: true,
            tableClassName: this.tableClassName,
            // Dnd has issues.
            disableDragAndDrop: true,
            colorButton: {
                foreColor: '#000000',
                backColor: '#FFFFFF'
            },
        } as Record<string, any>;

        if (this.height) {
            options.height = this.height;
        } else {
            let $scrollable = this.$el.closest('.modal-body');

            if (!$scrollable.length) {
                $scrollable = $(window);
            }

            this.$scrollable = $scrollable;

            $scrollable.off(`scroll.${this.cid}-edit`);
            $scrollable.on(`scroll.${this.cid}-edit`, (e: any) => this.onScrollEdit(e));
        }

        if (this.minHeight) {
            options.minHeight = this.minHeight;
        }

        this.destroySummernote();

        // @ts-ignore
        this.$summernote.summernote(options);
        this.summernoteIsInitialized = true;

        this.$toolbar = this.$el.find('.note-toolbar');
        this.$area = this.$el.find('.note-editing-area');

        this.$noteEditor = this.$el.find('> .note-editor');
		logger.debug('<<< Exiting enableWysiwygMode()');
    }

    protected focusOnInlineEdit() {
		logger.debug('>>> Entering focusOnInlineEdit()');
        if (this.$noteEditor)  {
            // @ts-ignore
            this.$summernote.summernote('focus');

            return;
        }

        super.focusOnInlineEdit();
		logger.debug('<<< Exiting focusOnInlineEdit()');
    }

    private uploadInlineAttachment(file: File): Promise<Model> {
        return new Promise((resolve, reject) => {
		logger.debug(`>>> Entering uploadInlineAttachment(file=${file})`);
            this.getModelFactory().create('Attachment').then(attachment => {
                const fileReader = new FileReader();

                fileReader.onload = (e) => {
                    attachment.set('name', file.name);
                    attachment.set('type', file.type);
                    attachment.set('role', 'Inline Attachment');
                    attachment.set('global', true);
                    attachment.set('size', file.size);

                    if (this.model.id) {
                        attachment.set('relatedId', this.model.id);
                    }

                    attachment.set('relatedType', this.model.entityType);
                    attachment.set('file', e.target?.result);
                    attachment.set('field', this.name);

                    attachment.save()
                        .then(() => resolve(attachment))
                        .catch(() => reject());
                };

				logger.error(`Exception in uploadInlineAttachment(file=${file}): (no error binding)`);
                fileReader.readAsDataURL(file);
            });
        });
    }

    private destroySummernote() {
		logger.debug('>>> Entering destroySummernote()');
        if (this.summernoteIsInitialized && this.$summernote) {
            // @ts-ignore
            this.$summernote.summernote('destroyAceCodeview');
            // @ts-ignore
            this.$summernote.summernote('destroy');
            this.summernoteIsInitialized = false;
			logger.debug(`destroySummernote(): this.summernoteIsInitialized → ${this.summernoteIsInitialized}`);
        }
    }

    private plainToHtml(html: string): string {
		logger.debug(`>>> Entering plainToHtml(html=${html})`);
        html = html || '';

		logger.debug(`plainToHtml(html=${html}): html → ${html}`);
		logger.debug(`<<< Exiting plainToHtml(html=${html})`);
        return html.replace(/\n/g, '<br>');
    }

    protected htmlToPlain(html: string): string {
        const div = document.createElement('div');
		logger.debug(`htmlToPlain(html=${html}): div → ${div}`);
        div.innerHTML = html;

		logger.debug(`htmlToPlain(html=${html}): div.innerHTML → ${div.innerHTML}`);
        function processNode(node: Node | HTMLElement): string {
            if (node.nodeType === Node.TEXT_NODE) {
				logger.debug(`>>> Entering htmlToPlain(html=${html})`);
				logger.debug(`<<< Exiting htmlToPlain(html=${html})`);
                return node.nodeValue as string;
            }
			logger.debug(`>>> Entering processNode(node=${node})`);

            if (node.nodeType === Node.ELEMENT_NODE) {
                if (node instanceof HTMLAnchorElement) {
                    if (node.textContent === node.href) {
                        return node.href;
                    }

                    return `${node.textContent} (${node.href})`;
                }

                if (node instanceof HTMLQuoteElement) {
                    return `> ${node.textContent.trim()}`;
                }

                switch ((node as HTMLElement).tagName.toLowerCase()) {
                    case 'br':
                    case 'p':
                    case 'div':
                        return `\n${Array.from(node.childNodes).map(processNode).join('')}\n`;
                }

			logger.debug(`<<< Exiting processNode(node=${node})`);
                return Array.from(node.childNodes).map(processNode).join('');
            }

            return '';
        }

        return processNode(div).replace(/\n{2,}/g, '\n\n').trim();
    }

    private disableWysiwygMode() {
		logger.debug('>>> Entering disableWysiwygMode()');
        this.destroySummernote();

        this.$noteEditor = null;

        if (this.$summernote) {
            this.$summernote.addClass('hidden');
        }

        this.$element?.removeClass('hidden');

        if (this.$scrollable) {
            this.$scrollable.off('scroll.' + this.cid + '-edit');
			logger.debug('<<< Exiting disableWysiwygMode()');
        }
    }

    fetch(): Record<string, unknown> {
        const data: Record<string, unknown> = {};

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug('>>> Entering fetch()');
        if (this.isHtml()) {
            // @ts-ignore
            let code = this.$summernote.summernote('code');
			logger.debug(`fetch(): code → ${code}`);

            if (code === '<p><br></p>') {
                code = '';
            }

            const imageTagString =
                `<img src="${window.location.origin}${window.location.pathname}?entryPoint=attachment`;

            code = code.replace(
                new RegExp(imageTagString.replace(/([.*+?^=!:${}()|\[\]\/\\])/g, "\\$1"), 'g'),
                '<img src="?entryPoint=attachment'
            );
            data[this.name] = code;
        } else {
            data[this.name] = this.$element?.val();
        }

        if (this.fetchEmptyValueAsNull && !data[this.name]) {
            data[this.name] = null;
        }

		logger.debug('<<< Exiting fetch()');
        return data;
    }

    private onScrollEdit(e: any) {
		logger.debug(`>>> Entering onScrollEdit(e=${e})`);
        const $target = $(e.target);
        const toolbarHeight = this.$toolbar.height() as number;
		logger.debug(`onScrollEdit(e=${e}): toolbarHeight → ${toolbarHeight}`);
        const toolbarWidth = this.$toolbar.parent().width();
		logger.debug(`onScrollEdit(e=${e}): toolbarWidth → ${toolbarWidth}`);
        let edgeTop: number = 0;
        let edgeTopAbsolute: number = 0;

        // noinspection JSIncompatibleTypesComparison
        if ($target.get(0) === window.document) {
            const $buttonContainer = $target.find('.detail-button-container:not(.hidden)');
            const offset = $buttonContainer.offset();

            if (offset) {
                edgeTop = offset.top + ($buttonContainer.outerHeight() as number);
                edgeTopAbsolute = edgeTop - ($(window).scrollTop() as number);
            }
        } else {
            const offset = $target.offset();
			logger.debug(`onScrollEdit(e=${e}): offset → ${offset}`);

            if (offset) {
                edgeTop = offset.top;
                edgeTopAbsolute = edgeTop - ($(window).scrollTop() as number);
            }
        }

        const top = this.$el.offset().top;
		logger.debug(`onScrollEdit(e=${e}): top → ${top}`);
        const bottom = top + this.$el.height() - toolbarHeight;
		logger.debug(`onScrollEdit(e=${e}): bottom → ${bottom}`);

        let toStick = false;
		logger.debug(`onScrollEdit(e=${e}): toStick → ${toStick}`);

        if (edgeTop > top && bottom > edgeTop) {
            toStick = true;
        }

        if (toStick) {
            this.$toolbar.css({
                top: edgeTopAbsolute + 'px',
                width: toolbarWidth + 'px',
            });

            this.$toolbar.addClass('sticked');

            this.$area.css({
                marginTop: toolbarHeight + 'px',
                backgroundColor: ''
            });

            return;
        }

        this.$toolbar.css({
            top: '',
            width: '',
        });

        this.$toolbar.removeClass('sticked');

        this.$area.css({
            marginTop: '',
        });
		logger.debug(`<<< Exiting onScrollEdit(e=${e})`);
    }

    private attachFile() {
		logger.debug('>>> Entering attachFile()');
        const $form = this.$el.closest('.record');

        $form.find(`.field[data-name="${this.params.attachmentField}"] input.file`).click();

        this.stopListening(this.model, 'attachment-uploaded:attachments');

        this.listenToOnce(this.model, 'attachment-uploaded:attachments', (attachments: Model[]) => {
            if (this.isEditMode()) {
                const msg = this.translate('Attached') + '\n' +
                    attachments.map(m => m.attributes.name).join('\n');
					logger.debug(`attachFile(): msg → ${msg}`);

                Ui.notify(msg, 'success', 3000);
				logger.debug('<<< Exiting attachFile()');
            }
        });
    }

    private initEspoPlugin() {
		logger.debug('>>> Entering initEspoPlugin()');
        const langSets = this.getLanguage().get('Global', 'sets', 'summernote') || {
            image: {},
            link: {},
            video: {},
        };

		logger.debug(`initEspoPlugin(): langSets → ${langSets}`);
        initSummernoteCustom(langSets);
		logger.debug('<<< Exiting initEspoPlugin()');
    }

    private htmlHasColors(string: string): boolean {
        if (string.includes('background-color:')) {
			logger.debug(`>>> Entering htmlHasColors(string=${string})`);
			logger.debug(`<<< Exiting htmlHasColors(string=${string})`);
            return true;
        }

        if (string.includes('color:')) {
            return true;
        }

        if (string.includes('<font color="')) {
            return true;
        }

        return false;
    }

    /**
     * @since 8.4.0
     */
    insertText(text: string) {
		logger.debug(`>>> Entering insertText(text=${text})`);
        if (this.isHtml()) {
            // @ts-ignore
            this.$summernote.summernote('insertText', text);
			logger.debug(`<<< Exiting insertText(text=${text})`);
        }
    }

    protected toSkipReRenderOnChange(): boolean {
        if (!this.element || !this.element.contains(document.activeElement)) {
			logger.debug('>>> Entering toSkipReRenderOnChange()');
			logger.debug('<<< Exiting toSkipReRenderOnChange()');
            return false;
        }

        if (!this.model.hasChanged(this.name)) {
            return true;
        }

        return false;
    }
}

export default WysiwygFieldView;
