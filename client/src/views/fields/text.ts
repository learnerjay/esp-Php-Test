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

import BaseFieldView, {BaseOptions, BaseParams, BaseViewSchema} from 'views/fields/base';
import MailtoHelper from 'helpers/misc/mailto';
import TextPreviewModalView from 'views/modals/text-preview';
import Ui from 'ui';
const logger = console;

/**
 * Parameters.
 */
export interface TextParams extends BaseParams {
    /**
     * Required.
     */
    required?: boolean;
    /**
     * A max length.
     */
    maxLength?: number;
    /**
     * A number of rows.
     */
    rows?: number;
    /**
     * A min number of rows.
     */
    rowsMin?: number;
    /**
     * No resize.
     */
    noResize?: boolean;
    /**
     * Disable 'See-more'.
     */
    seeMoreDisabled?: boolean;
    /**
     * Disable auto-height.
     */
    autoHeightDisabled?: boolean;
    /**
     * A height of cut in pixels.
     */
    cutHeight?: number;
    /**
     * Display raw text.
     */
    displayRawText?: boolean;
    /**
     * Display the preview button.
     */
    preview?: boolean;
    /**
     * An attachment-multiple field to connect with.
     */
    attachmentField?: string;
}

/**
 * Options.
 */
export interface TextOptions extends BaseOptions {
    /**
     * @internal
     */
    noResize?: boolean;
    /**
     * @internal
     */
    rowsMin?: number;
    /**
     * @internal
     */
    autoHeightDisabled?: boolean;
}

/**
 * A text field.
 */
class TextFieldView<
    S extends BaseViewSchema = BaseViewSchema,
    O extends TextOptions = TextOptions,
    P extends TextParams = TextParams,
> extends BaseFieldView<S, O, P> {

    readonly type: string = 'text'

    protected listTemplate = 'fields/text/list'
    protected detailTemplate = 'fields/text/detail'
    protected editTemplate = 'fields/text/edit'
    protected searchTemplate = 'fields/text/search'

    /**
     * Show-more is applied.
     *
     * @internal
     */
    seeMoreText: boolean = false

    protected readonly rowsDefault: number = 50000

    protected rowsMin: number = 2

    protected seeMoreDisabled: boolean = false

    protected cutHeight: number = 200

    protected noResize: boolean = false

    protected readonly changeInterval: number = 5

    protected readonly shrinkThreshold: number = 10;

    protected searchTypeList: string[] = [
        'contains',
        'startsWith',
        'equals',
        'endsWith',
        'like',
        'notContains',
        'notLike',
        'isEmpty',
        'isNotEmpty',
    ]

    private _lastLength: number | undefined

    private maxRows: number

    private previewButtonElement: HTMLElement | null

    protected textAreaElement: HTMLTextAreaElement | null

    private autoHeightDisabled: boolean

    private onKeyDownMarkdownBind: any
    private controlSeeMoreBind: any
    private onPasteBind: any

    private $text: JQuery
    private $seeMoreContainer: JQuery
    private $textContainer: JQuery

    protected setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.addActionHandler('seeMoreText', () => this.seeMore());
        this.addActionHandler('mailTo', (_, target) => this.mailTo(target.dataset.emailAddress as string));

        this.maxRows = this.params.rows || this.rowsDefault;
        this.noResize = this.options.noResize || this.params.noResize || this.noResize;
		logger.debug(`setup(): this.maxRows → ${this.maxRows}`);
        this.seeMoreDisabled = this.seeMoreDisabled || this.params.seeMoreDisabled || false;
        this.autoHeightDisabled = this.options.autoHeightDisabled || this.params.autoHeightDisabled ||
            this.autoHeightDisabled;

		logger.debug(`setup(): this.noResize → ${this.noResize}`);
		logger.debug(`setup(): this.seeMoreDisabled → ${this.seeMoreDisabled}`);
		logger.debug(`setup(): this.autoHeightDisabled → ${this.autoHeightDisabled}`);
        if (this.params.cutHeight) {
            this.cutHeight = this.params.cutHeight;
        }

		logger.debug(`setup(): this.cutHeight → ${this.cutHeight}`);
        this.rowsMin = this.options.rowsMin || this.params.rowsMin || this.rowsMin;

		logger.debug(`setup(): this.rowsMin → ${this.rowsMin}`);
        if (this.maxRows < this.rowsMin) {
            this.rowsMin = this.maxRows;
        }

        this.on('remove', () => {
            $(window).off('resize.see-more-' + this.cid);

            if (this.textAreaElement) {
                this.textAreaElement.removeEventListener('keydown', this.onKeyDownMarkdownBind);

                this.textAreaElement = null;
            }
        });

		logger.debug(`setup(): this.textAreaElement → ${this.textAreaElement}`);
        if (this.params.preview) {
            this.addHandler('input', 'textarea', (_, target) => {
                const text = (target as HTMLInputElement).value;
				logger.debug(`setup(): text → ${text}`);

                if (!this.previewButtonElement) {
                    return;
                }

                if (text) {
                    this.previewButtonElement.classList.remove('hidden');
                } else {
                    this.previewButtonElement.classList.add('hidden');
                }
            });

            this.addActionHandler('previewText', () => this.preview());
        }

        this.listenTo(this.model, `change:${this.name}`, (_m, _v, o: Record<string, any>) => {
            if (o.ui === true && this.mode === this.MODE_EDIT) {
                // After changing the field content it's reasonable to show all text
                // when returning to the detail mode.
                this.seeMoreText = true;
            }
        })

		logger.debug(`setup(): this.seeMoreText → ${this.seeMoreText}`);
        this.controlSeeMoreBind = this.controlSeeMore.bind(this);
        this.onPasteBind = this.onPaste.bind(this);
        this.onKeyDownMarkdownBind = this.onKeyDownMarkdown.bind(this);
    }

    protected setupSearch() {
		logger.debug('>>> Entering setupSearch()');
        this.addHandler('change', 'select.search-type', (_, target) => {
            this.handleSearchType((target as HTMLSelectElement).type);
        });
		logger.debug('<<< Exiting setupSearch()');
    }

    protected data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        if (
            this.model.get(this.name) !== null &&
            this.model.get(this.name) !== '' &&
            this.model.has(this.name)
        ) {
            data.isNotEmpty = true;
			logger.debug(`data(): data.isNotEmpty → ${data.isNotEmpty}`);
        }

        if (this.mode === this.MODE_SEARCH) {
            if (typeof this.searchParams?.value === 'string') {
                this.searchData.value = this.searchParams?.value;
            }
        }

        if (this.mode === this.MODE_EDIT) {
            data.rows = this.autoHeightDisabled ?
                this.maxRows :
				logger.debug(`data(): data.rows → ${data.rows}`);
                this.rowsMin;
        }

        data.valueIsSet = this.model.has(this.name);

        if (this.isReadMode()) {
            data.isCut = this.isCut();

            if (data.isCut) {
                data.cutHeight = this.cutHeight;
				logger.debug(`data(): data.cutHeight → ${data.cutHeight}`);
            }

            data.displayRawText = this.params.displayRawText;
			logger.debug(`data(): data.displayRawText → ${data.displayRawText}`);
        }

        data.htmlValue = undefined;
		logger.debug(`data(): data.htmlValue → ${data.htmlValue}`);
        data.noResize = this.noResize || (!this.autoHeightDisabled && !this.params.rows);
        data.preview = this.params.preview && !this.params.displayRawText;
		logger.debug(`data(): data.preview → ${data.preview}`);

		logger.debug('<<< Exiting data()');
        return data;
    }

    protected handleSearchType(type: string) {
		logger.debug(`>>> Entering handleSearchType(type=${type})`);
        if (['isEmpty', 'isNotEmpty'].includes(type)) {
            this.$el.find('input.main-element').addClass('hidden');
        } else {
            this.$el.find('input.main-element').removeClass('hidden');
			logger.debug(`<<< Exiting handleSearchType(type=${type})`);
        }
    }

    protected getValueForDisplay(): string {
		logger.debug('>>> Entering getValueForDisplay()');
        const text = this.model.get(this.name);
		logger.debug(`getValueForDisplay(): text → ${text}`);

		logger.debug('<<< Exiting getValueForDisplay()');
        return text || '';
    }

    /**
     * @internal
     */
    controlTextareaHeight(lastHeight?: number) {
		logger.debug(`>>> Entering controlTextareaHeight(lastHeight=${lastHeight})`);
        const scrollHeight = this.$element?.prop('scrollHeight');
        const clientHeight = this.$element?.prop('clientHeight');
		logger.debug(`controlTextareaHeight(lastHeight=${lastHeight}): scrollHeight → ${scrollHeight}`);
		logger.debug(`controlTextareaHeight(lastHeight=${lastHeight}): clientHeight → ${clientHeight}`);

        if (typeof lastHeight === 'undefined' && clientHeight === 0) {
            setTimeout(this.controlTextareaHeight.bind(this), 10);

            return;
        }

        const element = this.$element?.get(0) as HTMLTextAreaElement;
		logger.debug(`controlTextareaHeight(lastHeight=${lastHeight}): element → ${element}`);

        if (!element || element.value === undefined) {
            return;
        }

        const length = element.value.length;

        if (this._lastLength === undefined) {
            this._lastLength = length;
        }

		logger.debug(`controlTextareaHeight(lastHeight=${lastHeight}): this._lastLength → ${this._lastLength}`);
        if (length > this._lastLength) {
            this._lastLength = length;
        }

        if (clientHeight === lastHeight) {
            // @todo Revise.
            return;
        }

        if (scrollHeight > clientHeight + 1) {
            const rows = element.rows;

            if (this.maxRows && rows >= this.maxRows) {
                return;
            }

            element.rows ++;

            this.controlTextareaHeight(clientHeight);

            return;
        }

        if ((this.$element?.val() as string).length === 0) {
            element.rows = this.rowsMin;

            return;
        }

        const tryShrink = () => {
			logger.debug('>>> Entering tryShrink()');
            const rows = element.rows;

            if (this.rowsMin && rows - 1 <= this.rowsMin) {
                return;
            }

            element.rows --;

            if (element.scrollHeight > element.clientHeight + 1) {
                this.controlTextareaHeight();

                return;
            }

            tryShrink();
			logger.debug('<<< Exiting tryShrink()');
        };

        if (length < this._lastLength - this.shrinkThreshold) {
            this._lastLength = length;

            tryShrink();
        }
		logger.debug(`<<< Exiting controlTextareaHeight(lastHeight=${lastHeight})`);
    }

    protected isCut(): boolean {
		logger.debug('>>> Entering isCut()');
		logger.debug('<<< Exiting isCut()');
        return !this.seeMoreText && !this.seeMoreDisabled;
    }

    private controlSeeMore() {
		logger.debug('>>> Entering controlSeeMore()');
        if (!this.isCut()) {
            return;
        }

        if (this.$text.height() as number > this.cutHeight) {
            this.$seeMoreContainer.removeClass('hidden');
            this.$textContainer.addClass('cut');
        } else {
            this.$seeMoreContainer.addClass('hidden');
            this.$textContainer.removeClass('cut');
        }
		logger.debug('<<< Exiting controlSeeMore()');
    }

    protected afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.textAreaElement = null;

        if (this.mode === this.MODE_EDIT) {
            this.textAreaElement = this.element ? this.element.querySelector('textarea') : null;
			logger.debug(`afterRender(): this.textAreaElement → ${this.textAreaElement}`);
        }

        super.afterRender();

        if (this.isReadMode()) {
            $(window).off(`resize.see-more-${this.cid}`);

            this.$textContainer = this.$el.find('> .complex-text-container');
            this.$text = this.$textContainer.find('> .complex-text');
            this.$seeMoreContainer = this.$el.find('> .see-more-container');

            if (this.isCut()) {
                this.controlSeeMore();

                if (this.model.get(this.name) && this.$text.height() === 0) {
                    this.$textContainer.addClass('cut');

                    setTimeout(this.controlSeeMore.bind(this), 50);
                }

                if (this.recordHelper) {
                    this.listenTo(this.recordHelper, 'panel-show', () => this.controlSeeMore());
                }

                this.on('panel-show-propagated', () => this.controlSeeMore());

                $(window).on('resize.see-more-' + this.cid, () => {
                    this.controlSeeMore();
                });

                // @todo Revise stream post with empty text.

                this.element.querySelectorAll('img').forEach(image => {
                    image.addEventListener('load', this.controlSeeMoreBind);
                });
            }
        }

        if (this.mode === this.MODE_EDIT) {
            const text = this.getValueForDisplay();
			logger.debug(`afterRender(): text → ${text}`);

            if (text) {
                this.$element?.val(text);
            }

            this.previewButtonElement = this.element ?
                this.element.querySelector('a[data-action="previewText"]') : null;
				logger.debug(`afterRender(): this.previewButtonElement → ${this.previewButtonElement}`);

            const textAreaElement = this.textAreaElement
			logger.debug(`afterRender(): textAreaElement → ${textAreaElement}`);

            if (this.params.attachmentField && textAreaElement) {
                textAreaElement.removeEventListener('paste', this.onPasteBind);
                textAreaElement.addEventListener('paste', this.onPasteBind);
            }

            if (!this.params.displayRawText) {
                this.initTextareaMarkdownHelper();
            }
        }

        if (this.mode === this.MODE_SEARCH) {
            const type = this.$el.find('select.search-type').val();
			logger.debug(`afterRender(): type → ${type}`);

            this.handleSearchType(type);

            this.$el.find('select.search-type').on('change', () => {
                this.trigger('change');
            });

            this.$element?.on('input', () => {
                this.trigger('change');
            });
        }

        if (this.mode === this.MODE_EDIT && !this.autoHeightDisabled) {
            if (!this.autoHeightDisabled) {
                this.controlTextareaHeight();

                this.$element?.on('input', () => this.controlTextareaHeight());
            }

            let lastChangeKeydown = Date.now();
			logger.debug(`afterRender(): lastChangeKeydown → ${lastChangeKeydown}`);
            const changeKeydownInterval = this.changeInterval * 1000;

            this.$element?.on('keydown', () => {
                if (Date.now() - lastChangeKeydown > changeKeydownInterval) {
                    this.trigger('change');
                    lastChangeKeydown = Date.now();
					logger.debug('<<< Exiting afterRender()');
                }
            });
        }
    }

    fetch(): Record<string, unknown> {
        const data: Record<string, unknown> = {};

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        let value = (this.$element?.val() || null) as string | null;
		logger.debug(`fetch(): value → ${value}`);

        if (value && value.trim() === '') {
			logger.debug('>>> Entering fetch()');
			logger.debug('<<< Exiting fetch()');
            value = '';
        }

        data[this.name] = value

        return data;
    }

    fetchSearch(): Record<string, unknown> | null {
        const type = this.fetchSearchType() || 'startsWith';
		logger.debug(`fetchSearch(): type → ${type}`);

        if (type === 'isEmpty') {
			logger.debug('>>> Entering fetchSearch()');
            return  {
                type: 'or',
                value: [
                    {
                        type: 'isNull',
                        field: this.name,
                    },
                    {
                        type: 'equals',
                        field: this.name,
                        value: ''
                    }
                ],
                data: {
                    type: type,
                },
            };
        }

        if (type === 'isNotEmpty') {
            return  {
                type: 'and',
                value: [
                    {
                        type: 'notEquals',
                        field: this.name,
                        value: '',
                    },
                    {
                        type: 'isNotNull',
                        field: this.name,
                        value: null,
                    }
                ],
                data: {
                    type: type,
                },
            };
        }

        const value = this.$element?.val()?.toString()?.trim();
		logger.debug(`fetchSearch(): value → ${value}`);

        if (value) {
            return {
                value: value,
                type: type,
            };
        }

        return null;
    }

    protected getSearchType(): string | null {
		logger.debug('>>> Entering getSearchType()');
		logger.debug('<<< Exiting getSearchType()');
        return this.getSearchParamsData().type ??
            this.searchParams?.typeFront ??
            this.searchParams?.type ??
            null;
    }

    protected async mailTo(emailAddress: string) {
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

        const viewName =  'views/modals/compose-email';
		logger.debug(`mailTo(emailAddress=${emailAddress}): viewName → ${viewName}`);


        Ui.notifyWait();

        const view = await this.createView('quickCreate', viewName, {attributes: attributes});
		logger.debug(`mailTo(emailAddress=${emailAddress}): view → ${view}`);

        await view.render();

        Ui.notify();
		logger.debug(`<<< Exiting mailTo(emailAddress=${emailAddress})`);
    }

    /**
     * Show the preview modal.
     *
     * @since 9.0.0
     */
    async preview(): Promise<void> {
		logger.debug('>>> Entering preview()');
        const text = this.model.attributes[this.name] || '';
		logger.debug(`preview(): text → ${text}`);

        const view = new TextPreviewModalView({text: text});
		logger.debug(`preview(): view → ${view}`);

        await this.assignView('modal', view);
        await view.render();
		logger.debug('<<< Exiting preview()');
    }

    protected onPaste(event: ClipboardEvent) {
		logger.debug(`>>> Entering onPaste(event=${event})`);
        const items = event.clipboardData?.items;

        if (!items) {
            return;
        }

        for (let i = 0; i < items.length; i++) {
            if (!items[i].type.startsWith('image')) {
                continue;
            }

            const blob = items[i].getAsFile();
			logger.debug(`onPaste(event=${event}): blob → ${blob}`);

            this.recordHelper?.trigger('upload-files:' + this.params.attachmentField, [blob]);
        }
		logger.debug(`<<< Exiting onPaste(event=${event})`);
    }

    /**
     * @since 9.0.0
     */
    async seeMore(): Promise<void> {
		logger.debug('>>> Entering seeMore()');
        this.seeMoreText = true;

        await this.reRender();
		logger.debug(`seeMore(): this.seeMoreText → ${this.seeMoreText}`);
    }

    private initTextareaMarkdownHelper() {
		logger.debug('>>> Entering initTextareaMarkdownHelper()');
        if (!this.textAreaElement) {
            return;
        }

        this.textAreaElement.addEventListener('keydown', this.onKeyDownMarkdownBind);
		logger.debug('<<< Exiting initTextareaMarkdownHelper()');
    }

    private _lastEnteredKeyIsEnter: boolean = false

    private onKeyDownMarkdown(event: KeyboardEvent) {
		logger.debug(`>>> Entering onKeyDownMarkdown(event=${event})`);
        const key = Espo.Utils.getKeyFromKeyEvent(event);

		logger.warn(`onKeyDownMarkdown(event=${event}): key → ${key}`);
        if (key !== 'Enter') {
            this._lastEnteredKeyIsEnter = false;

			logger.debug(`onKeyDownMarkdown(event=${event}): this._lastEnteredKeyIsEnter → ${this._lastEnteredKeyIsEnter}`);
            this.handleKeyDownMarkdown(event, key);

            return;
        }

        const lastEnteredKeyIsEnter = this._lastEnteredKeyIsEnter;

        this._lastEnteredKeyIsEnter = true;

        const target = event.target;

        if (!(target instanceof HTMLTextAreaElement)) {
            return;
        }

        const {selectionStart, selectionEnd, value} = target;

        const before = value.substring(0, selectionStart);
		logger.debug(`onKeyDownMarkdown(event=${event}): before → ${before}`);
        const after = value.substring(selectionEnd);
		logger.debug(`onKeyDownMarkdown(event=${event}): after → ${after}`);

        // Last line, a list item syntax.
        const match = before.match(/(^|\n)( *[-*]|\d+\.) ([^\n]*)$/);
		logger.debug(`onKeyDownMarkdown(event=${event}): match → ${match}`);

        if (!match) {
            // Prevent unwanted scroll applied by the browser on enter.
            const previousWindowScroll = window.scrollY;
            setTimeout(() => window.scrollTo({top: previousWindowScroll}), 0);

            this.controlTextareaHeight();

            return;
        }

        event.preventDefault();

        if (match[3].trim() === '' && lastEnteredKeyIsEnter) {
            target.value = before.substring(0, match.index) + '\n' + after;
            target.selectionStart = target.selectionEnd = target.value.length - after.length;

            this.controlTextareaHeight();

		logger.debug(`onKeyDownMarkdown(event=${event}): target.selectionStart → ${target.selectionStart}`);
            return;
        }

        let itemPart = match[2];
		logger.debug(`onKeyDownMarkdown(event=${event}): itemPart → ${itemPart}`);

        const matchPart = itemPart.match(/( *)(\d+)/);
		logger.debug(`onKeyDownMarkdown(event=${event}): matchPart → ${matchPart}`);

        if (matchPart) {
            const number = parseInt(matchPart[2]);
			logger.debug(`onKeyDownMarkdown(event=${event}): number → ${number}`);

            if (!isNaN(number)) {
                itemPart = matchPart[1] + (number + 1).toString() + '.';
            }
        }

        const newLine = "\n" + itemPart + " ";
		logger.debug(`onKeyDownMarkdown(event=${event}): newLine → ${newLine}`);

        target.value = before + newLine + after;
		logger.debug(`onKeyDownMarkdown(event=${event}): target.value → ${target.value}`);
        target.selectionStart = target.selectionEnd = target.value.length - after.length;

        this.controlTextareaHeight();
		logger.debug(`<<< Exiting onKeyDownMarkdown(event=${event})`);
    }

    private handleKeyDownMarkdown(event: KeyboardEvent, key: string) {
		logger.debug(`>>> Entering handleKeyDownMarkdown(event=${event},key=${key})`);
        const target = event.target;

		logger.debug(`handleKeyDownMarkdown(event=${event},key=${key}): target → ${target}`);
        if (!(target instanceof HTMLTextAreaElement)) {
            return;
        }

        const toggleWrap = (wrapper: string) => {
			logger.debug(`>>> Entering toggleWrap(wrapper=${wrapper})`);
            const {selectionStart, selectionEnd} = target;

            let text = target.value.substring(selectionStart, selectionEnd);
			logger.debug(`toggleWrap(wrapper=${wrapper}): text → ${text}`);

            if (text === '') {
                return;
            }

            let textPrevious = text;
			logger.debug(`toggleWrap(wrapper=${wrapper}): textPrevious → ${textPrevious}`);

            text = text.trimStart();

            const startPart = textPrevious.substring(0, textPrevious.length - text.length);
			logger.debug(`toggleWrap(wrapper=${wrapper}): startPart → ${startPart}`);

            textPrevious = text;

            text = text.trimEnd();

            const endPart = textPrevious.substring(text.length);
			logger.debug(`toggleWrap(wrapper=${wrapper}): endPart → ${endPart}`);

            if (text.startsWith(wrapper) && text.endsWith(wrapper)) {
                text = text.slice(wrapper.length, - wrapper.length);
            } else {
                text = wrapper + text + wrapper;
            }

            const newText = startPart + text + endPart;

            // noinspection JSDeprecatedSymbols
            document.execCommand('insertText', false, newText);

            const newStart = selectionStart + startPart.length;

            target.setSelectionRange(newStart, newStart + text.length);

            event.preventDefault();
            event.stopPropagation();
			logger.debug(`<<< Exiting toggleWrap(wrapper=${wrapper})`);
        };

        if (key === 'Control+KeyB') {
            toggleWrap('**');
        }

        if (key === 'Control+KeyI') {
            toggleWrap('_');
        }
		logger.debug(`<<< Exiting handleKeyDownMarkdown(event=${event},key=${key})`);
    }
}

export default TextFieldView;
