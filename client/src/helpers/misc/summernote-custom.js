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

import $ from 'jquery';
import EditTableModalView from 'views/wysiwyg/modals/edit-table';
import EditCellModalView from 'views/wysiwyg/modals/edit-cell';
const logger = console;

/**
 * @type {{
 *     edit: import('ace-builds').edit,
 *     require: import('ace-builds').require,
 * }}
 */
let ace;

function init(langSets) {
	logger.info(`>>> Entering init(langSets=${langSets})`);
    $.extend($.summernote.options, {
        espoImage: {
            icon: '<i class="note-icon-picture"/>',
            tooltip: langSets.image.image,
        },
        espoLink: {
            icon: '<i class="note-icon-link"/>',
            tooltip: langSets.link.link,
        },
        espoTable: {
            icon: '<i class="note-icon-table"/>',
            tooltip: langSets.table.table,
        },
        popover: {
            table: [
                ['custom', ['tableParams', 'cellParams']],
                ['add', ['addRowDown', 'addRowUp', 'addColLeft', 'addColRight']],
                ['delete', ['deleteRow', 'deleteCol', 'deleteTable']],
            ],
        },
    });

    $.extend($.summernote.plugins, {
        'cellParams': function (/** Record */context) {
			logger.info('>>> Entering cellParams()');
            const ui = $.summernote.ui;

            const options = context.options;
            const view = /** @type {import('view').default} */options.espoView;
			logger.debug(`cellParams(): view → ${view}`);

            if (!view) {
                return;
            }

            context.memo('button.cellParams', () => {
                return ui.button({
                    className: '',
                    contents: '<i class="far fa-square fa-sm"/>',
                    tooltip: view.translate('cell', 'wysiwygLabels'),
                    click: () => {
                        context.invoke('cellParams.show');
						logger.info('<<< Exiting click()');
                    },
                }).render();
            });

            this.show = function () {
				logger.info('>>> Entering show()');
                const range = context.invoke('editor.getLastRange');
                const $td = $(range.ec).closest('td,th');
				logger.debug(`show(): range → ${range}`);
                const td = /** @type {HTMLTableCellElement} */$td[0];

                const width = td.style.width;
                const height = td.style.height;
                const backgroundColor = td.style.backgroundColor;
                const verticalAlign = td.style.verticalAlign;

                const params = {
                    width,
                    height,
                    backgroundColor,
                    verticalAlign,
                };

                //const prevParams = params;

                const modalView = new EditCellModalView({
                    params,
                    headerText: view.translate('cell', 'wysiwygLabels'),
                    onApply: params => applyParams(params),
                });

				logger.debug(`show(): modalView → ${modalView}`);
                view.assignView('dialog', modalView)
                    .then(() => {
                        modalView.render();
                    });

                /**
                 * @param {{
                 *     width: string|null,
                 *     height: string|null,
                 *     backgroundColor: string|null,
                 *     verticalAlign: string|null,
                 * }} params
                 */
                const applyParams = params => {
                    let backgroundColor = td.style.backgroundColor;

                    if (backgroundColor === 'transparent') {
                        backgroundColor = null;
                    }

                    td.style.backgroundColor = params.backgroundColor;
                    td.style.width = params.width;
                    td.style.height = params.height;
                    td.style.verticalAlign = params.verticalAlign;
                };
				logger.info('<<< Exiting show()');
            };

			logger.info('<<< Exiting cellParams()');
            this.destroy = function () {
				logger.info('>>> Entering destroy()');
                if (view) {
                    view.clearView('dialog');
					logger.info('<<< Exiting destroy()');
                }
            };
        },
        'tableParams': function (/** Record */context) {
			logger.info('>>> Entering tableParams()');
            const ui = $.summernote.ui;

            const options = context.options;
            const view = /** @type {import('view').default} */options.espoView;
			logger.debug(`tableParams(): view → ${view}`);

            if (!view) {
                // Prevents an issue with a collapsed modal.
                // @todo Revise.
                return;
            }

            context.memo('button.tableParams', () => {
                return ui.button({
                    className: '',
                    contents: '<i class="note-icon-table"/>',
                    tooltip: langSets.table.table,
                    click: () => {
                        context.invoke('tableParams.show');
						logger.info('>>> Entering click()');
                    },
                }).render();
            });

            this.show = function () {
                const range = context.invoke('editor.getLastRange');
                const $table = $(range.ec).closest('table');
                const table = /** @type {HTMLTableElement} */$table[0];

                let borderWidth = table.style.borderWidth;

                if (borderWidth !== null) { // @todo
                    for (const /** HTMLTableCellElement */cell of table.querySelectorAll('td, th')) {
                        if (cell.style.borderWidth !== borderWidth) {
                            borderWidth = null;

                            break;
                        }
                    }
                }

                let backgroundColor = table.style.backgroundColor;

                if (backgroundColor === 'transparent') {
                    backgroundColor = null;
                }

                let borderColor = table.style.borderColor;

                if (borderColor !== null) { // @todo
                    for (const /** HTMLTableCellElement */cell of table.querySelectorAll('td, th')) {
                        if (cell.style.borderColor !== borderColor) {
                            borderColor = null;

                            break;
                        }
                    }
                }

                let cellPadding = null;

                for (const /** HTMLTableCellElement */cell of table.querySelectorAll('td, th')) {
                    if (cellPadding !== null && cell.style.padding !== cellPadding) {
                        cellPadding = null;

                        break;
                    }

                    cellPadding = cell.style.padding;
                }

                let align = null;
				logger.debug(`show(): align → ${align}`);

                if (table.style.marginLeft === 'auto' && table.style.marginRight === '0px') {
                    align = 'right';
                } else if (table.style.marginLeft === 'auto' && table.style.marginRight === 'auto') {
                    align = 'center';
                } else if (table.style.marginLeft === '0px' && table.style.marginRight === 'auto') {
                    align = 'left';
                }

                const width = table.style.width;
                const height = table.style.height;

                const params = {
                    align,
                    width,
                    height,
                    borderWidth,
                    borderColor,
                    cellPadding,
                    backgroundColor,
                };

                const prevParams = params;

                const modalView = new EditTableModalView({
                    params,
                    headerText: langSets.table.table,
                    onApply: params => applyParams(params),
                });

                view.assignView('dialog', modalView)
                    .then(() => {
                        modalView.render();
                    });

                /**
                 * @param {{
                 *     align: string|null,
                 *     width: string|null,
                 *     height: string|null,
                 *     borderWidth: string|null,
                 *     borderColor: string|null,
                 *     cellPadding: string|null,
                 *     backgroundColor: string|null,
                 * }} params
                 */
                const applyParams = params => {
                    if (params.align === 'left') {
                        table.style.marginLeft = '0';
                        table.style.marginRight = 'auto';
                    } else if (params.align === 'right') {
                        table.style.marginLeft = 'auto';
                        table.style.marginRight = '0';
                    } else if (params.align === 'center') {
                        table.style.marginLeft = 'auto';
                        table.style.marginRight = 'auto';
                    } else if (params.align === null && prevParams.align !== null) {
                        table.style.marginLeft = null;
                        table.style.marginRight = null;
                    }

                    table.style.backgroundColor = params.backgroundColor;
                    table.style.width = params.width;
                    table.style.height = params.height;

                    if (params.borderWidth !== null || prevParams.borderWidth !== null) {
                        table.style.borderWidth = params.borderWidth;
                        table.style.borderStyle = params.borderWidth !== null ? 'solid' : null;

                        for (const /** HTMLTableCellElement */cell of table.querySelectorAll('td, th')) {
                            cell.style.borderWidth = params.borderWidth;
                            cell.style.borderStyle = params.borderWidth !== null ? 'solid' : null;
                        }
                    }

                    if (params.borderColor !== null || prevParams.borderColor !== null) {
                        table.style.borderColor = params.borderColor;

                        for (const /** HTMLTableCellElement */cell of table.querySelectorAll('td, th')) {
                            cell.style.borderColor = params.borderColor;
                        }
                    }

                    if (params.cellPadding !== null || prevParams.padding !== null) {
                        for (const /** HTMLTableCellElement */cell of table.querySelectorAll('td, th')) {
                            cell.style.padding = params.cellPadding;
                        }
                    }
                };
            };

			logger.info('<<< Exiting tableParams()');
            this.destroy = function () {
                if (view) {
                    view.clearView('dialog');
                }
            };
        },

        'aceCodeview': function (/** Record */context) {
			logger.info('>>> Entering aceCodeview()');
            const ui = $.summernote.ui;
            const options = context.options;

            const lang = options.langInfo;
            /** @type {JQuery} */
            const $editor = context.layoutInfo.editor;
            /** @type {JQuery} */
            const $editable = context.layoutInfo.editable;

            const view = /** @type {import('view').default} */options.espoView;
			logger.debug(`aceCodeview(): view → ${view}`);

            if (!view) {
                return;
            }

            // noinspection SpellCheckingInspection
            let $codable;
            /** @type {import('ace-builds').Ace.Editor} */
            let aceEditor;
            let isActivated = false;
            let isReplaced = false;
            let isBeingActivated = false;
            const EMPTY = '<p>&nbsp;</p>';
			logger.debug(`aceCodeview(): EMPTY → ${EMPTY}`);

            context.destroyAceCodeview = function () {
				logger.info('>>> Entering destroyAceCodeview()');
                if (isActivated) {
                    deactivate();
					logger.info('<<< Exiting destroyAceCodeview()');
                }
            };

            context.code = function (html) {
                if (html === undefined) {
                    let value;

                    if (isActivated) {
                        value = prepareValue(aceEditor.getValue()) || EMPTY

                        $editable.html(value);
                    }

                    return isActivated ? value : $editable.html();
                }

                if (isActivated) {
                    aceEditor.setValue(html);
                }

                $editable.html(html);

                this.$note.val(html);
                context.triggerEvent('change', html, $editable);
				logger.info(`<<< Exiting code(html=${html})`);
            };

            const id = 'editor-' + Math.random().toString(36).substring(2, 17);
			logger.debug(`aceCodeview(): id → ${id}`);

            const prepareValue = (input) => {
				logger.info(`>>> Entering prepareValue(input=${input})`);
				logger.info(`<<< Exiting prepareValue(input=${input})`);
                return input;
            };

            const prepareHtml = (/** string */input) => {
				logger.info('>>> Entering prepareHtml()');
                return prepareValue(input);
            };

            const toggle = () => {
				logger.info('>>> Entering toggle()');
                isActivated ?
                    deactivate() :
                    activate();

                context.triggerEvent('codeview.toggled');
				logger.info('<<< Exiting toggle()');
				logger.debug(`toggle(): this._isFullscreen → ${this._isFullscreen}`);
            };

            const deactivate = () => {
				logger.info('>>> Entering deactivate()');
                if (!isActivated) {
                    return;
                }

                $codable.addClass('hidden');

                let value = prepareValue(aceEditor.getValue()) || EMPTY;
                value = context.invoke('codeview.purify', value);
				logger.debug(`deactivate(): value → ${value}`);

                const isChange = $editable.html() !== value;
				logger.debug(`deactivate(): isChange → ${isChange}`);

                $editable.html(value);

                $editor.removeClass('codeview');

                if (isChange) {
                    context.triggerEvent('change', $editable.html(), $editable);
                }

                $editable.focus();
                context.invoke('toolbar.updateCodeview', false);
                context.invoke('airPopover.updateCodeview', false);

                if (aceEditor) {
                    aceEditor.destroy();
                    aceEditor = null;
                }

                context.aceEditor = undefined;

                isActivated = false;
            };

            const activate = () => {
				logger.info('>>> Entering activate()');
                if (isBeingActivated) {
                    return;
                }

                isBeingActivated = true;

                context.invoke('toolbar.updateCodeview', true);
                context.invoke('airPopover.updateCodeview', true);
                $editor.addClass('codeview');

                if (!isReplaced) {
                    $codable = $('<div>')
                        .attr('id', id)
                        .css('minHeight', 40 + 'px');
                    $(context.layoutInfo.codable).replaceWith($codable);

                    context.$aceCodable = $codable;

                    isReplaced = true;
                }

                $codable.removeClass('hidden');

                if ($editor.hasClass('fullscreen')) {
                    $codable.css('height', $editable.css('height'));
                }

                requireAce().then(() => {
                    const html = prepareHtml($editable.html());
					logger.debug(`activate(): html → ${html}`);

                    aceEditor = ace.edit(id);

                    aceEditor.setValue(html);

                    aceEditor.setOptions({
                        maxLines: !$editor.hasClass('fullscreen') ? 100000: null,
                        enableLiveAutocompletion: true,
                        tabSize: 2,
                        useSoftTabs: true,
                    });

                    aceEditor.setOptions({fontFamily: 'var(--font-family-monospace)'});
                    aceEditor.setFontSize('var(--font-size-small)');
                    aceEditor.container.style.lineHeight = 'var(--line-height-small)';
                    aceEditor.renderer.updateFontSize();

                    if (options.isDark) {
                        aceEditor.setOptions({theme: 'ace/theme/tomorrow_night'});
                    }

                    aceEditor.getSession().setUseWrapMode(true);
                    aceEditor.setShowPrintMargin(false);
                    aceEditor.getSession().setUseWorker(false);
                    aceEditor.commands.removeCommand('find');
                    aceEditor.setHighlightActiveLine(false);
                    aceEditor.focus();

                    try {
                        aceEditor.gotoLine(0, 0, false);
                    }
                    catch (e) {}
					logger.error(`Exception in init(langSets=${langSets}): ${e.message}`, e);

					logger.error('Exception in aceCodeview():', e.message, e);
                    aceEditor.on('blur', e => {
						logger.error('Exception in activate():', e.message, e);
                        context.triggerEvent('blur.codeview', aceEditor.getValue(), e);
                    });
                    aceEditor.on('change', () => {
                        context.triggerEvent('change.codeview', aceEditor.getValue());
                    });

                    // noinspection JSValidateTypes
                    context.aceEditor = aceEditor;

                    const modeToRequired = options.handlebars ?
                        'ace/mode/handlebars' :
                        'ace/mode/html';

                    if (options.handlebars) {
                        aceEditor.completers ??= [];

                        aceEditor.completers.push({
                            getCompletions(editor, session, pos, prefix, callback) {
								logger.info(`>>> Entering getCompletions(editor=${editor},session=${session},pos=${pos},prefix=${prefix},callback=${callback})`);
                                const before = session.getLine(pos.row).substring(0, pos.column);

								logger.debug(`getCompletions(editor=${editor},session=${session},pos=${pos},prefix=${prefix},callback=${callback}): before → ${before}`);
                                const lastOpen = before.lastIndexOf('<');
								logger.debug(`getCompletions(editor=${editor},session=${session},pos=${pos},prefix=${prefix},callback=${callback}): lastOpen → ${lastOpen}`);
                                const lastClose = before.lastIndexOf('>');
								logger.debug(`getCompletions(editor=${editor},session=${session},pos=${pos},prefix=${prefix},callback=${callback}): lastClose → ${lastClose}`);

                                const insideTag = lastOpen > lastClose;

                                if (!insideTag) {
									logger.info(`<<< Exiting getCompletions(editor=${editor},session=${session},pos=${pos},prefix=${prefix},callback=${callback})`);
                                    return callback(null, []);
                                }

                                callback(null, [
                                    {
                                        caption: 'x-if',
                                        snippet: 'x-if="\{\{${1}\}\}"',
                                        value: 'x-if',
                                        meta: 'attribute'
                                    },
                                    {
                                        caption: 'iterate',
                                        snippet: 'iterate="\{\{${1}\}\}"',
                                        value: 'iterate',
                                        meta: 'attribute'
                                    },
                                ]);
                            }
                        });
                    }

                    const Mode = ace.require(modeToRequired).Mode;
                    aceEditor.session.setMode(new Mode());

                    isActivated = true;
                    isBeingActivated = false;
                });
				logger.info('<<< Exiting activate()');
            };

            context.memo('button.aceCodeview', () => {
                return ui.button({
                    className: 'btn-codeview note-codeview-keep',
                    contents: '<i class="note-icon-code"/>',
                    tooltip: lang.options.codeview,
                    click: () => toggle(),
                }).render();
            });

            /**
             * @return Promise
             */
            const requireAce = function () {
				logger.info('>>> Entering requireAce()');
                return Espo.loader.requirePromise('lib!ace')
                    .then(lib => {
                        ace = /** window.ace */lib;

                        const list = [
                            Espo.loader.requirePromise('lib!ace-ext-language_tools'),
                        ];

                        list.push(
                            options.handlebars ?
                                Espo.loader.requirePromise('lib!ace-mode-handlebars') :
                                Espo.loader.requirePromise('lib!ace-mode-html')
                        );

                        if (options.isDark) {
                            list.push(Espo.loader.requirePromise('lib!ace-theme-tomorrow_night'));
                        }

					logger.info('<<< Exiting requireAce()');
                        return Promise.all(list);
                    });
            }
        },

        'espoTable': function (context) {
			logger.info(`>>> Entering espoTable(context=${context})`);
            const ui = $.summernote.ui;
            const options = context.options;
            const self = options.espoView;
            const lang = options.langInfo;

            if (!self) {
                return;
            }

            context.memo('button.espoTable', () => {
                return ui.buttonGroup([
                    ui.button({
                        className: 'dropdown-toggle',
                        contents: ui.dropdownButtonContents(ui.icon(options.icons.table), options),
                        tooltip: options.espoTable.tooltip,
                        data: {
                            toggle: 'dropdown',
                        },
                    }),
                    ui.dropdown({
                        title: lang.table.table,
                        className: 'note-table',
                        items: [
                            '<div class="note-dimension-picker">',
                            '<div class="note-dimension-picker-mousecatcher" data-event="insertTable" data-value="1x1"></div>',
                            '<div class="note-dimension-picker-highlighted"></div>',
                            '<div class="note-dimension-picker-unhighlighted"></div>',
                            '</div>',
                            '<div class="note-dimension-display">1 x 1</div>',
                        ].join(''),
                    }),
                ], {
                    callback: ($node) => {
                        const $catcher = $node.find('.note-dimension-picker-mousecatcher');

                        const createTable = (colCount, rowCount, options) => {
							logger.info(`>>> Entering createTable(colCount=${colCount},rowCount=${rowCount},options=${options})`);
                            const tds = [];
                            let tdHTML;

                            for (let idxCol = 0; idxCol < colCount; idxCol++) {
                                tds.push('<td>&nbsp;</td>');
                            }

                            tdHTML = tds.join('\n');
                            const trs = [];
                            let trHTML;
							logger.debug(`createTable(colCount=${colCount},rowCount=${rowCount},options=${options}): tdHTML → ${tdHTML}`);

                            for (let idxRow = 0; idxRow < rowCount; idxRow++) {
                                trs.push('<tr>' + tdHTML + '</tr>');
                            }

                            trHTML = trs.join('\n');
                            const $table = $('<table>\n' + trHTML + '</table>');

							logger.debug(`createTable(colCount=${colCount},rowCount=${rowCount},options=${options}): trHTML → ${trHTML}`);
                            /*if (options.tableBorderWidth !== undefined) {
                                $table.attr('border', options.tableBorderWidth);
                            }

                            if (options.tableCellPadding !== undefined) {
                                $table.attr('cellpadding', options.tableCellPadding);
                            }*/

                            $table.css({
                                width: '100%',
                                borderCollapse: 'collapse',
                                //borderSpacing: 0,
                            });

                            if (options && options.tableClassName) {
                                $table.addClass(options.tableClassName);
                            }

							logger.info(`<<< Exiting createTable(colCount=${colCount},rowCount=${rowCount},options=${options})`);
                            return $table[0];
                        };

                        $catcher
                            .css({
                                width: options.insertTableMaxSize.col + 'em',
                                height: options.insertTableMaxSize.row + 'em',
                            })
                            .mousedown(() => {
                                const $note = context.$note;
                                const dims = $catcher.data('value').split('x');

                                const range = $note.summernote('editor.getLastRange').deleteContents();

                                createTable(dims[0], dims[1], options)

                                range.insertNode(
                                    createTable(dims[0], dims[1], options)
                                );
                            })
                            .on('mousemove', event => {
                                const PX_PER_EM = 18;
                                const $picker = $(event.target.parentNode);

                                const $dimensionDisplay = $picker.next();
                                const $catcher = $picker.find('.note-dimension-picker-mousecatcher');
                                const $highlighted = $picker.find('.note-dimension-picker-highlighted');
                                const $unhighlighted = $picker.find('.note-dimension-picker-unhighlighted');
                                let posOffset;

                                if (event.offsetX === undefined) {
                                    const posCatcher = $(event.target).offset();
                                    posOffset = {
                                        x: event.pageX - posCatcher.left,
                                        y: event.pageY - posCatcher.top
                                    };
                                } else {
                                    posOffset = {
                                        x: event.offsetX,
                                        y: event.offsetY
                                    };
                                }

                                const dim = {
                                    c: Math.ceil(posOffset.x / PX_PER_EM) || 1,
                                    r: Math.ceil(posOffset.y / PX_PER_EM) || 1
                                };
                                $highlighted.css({
                                    width: dim.c + 'em',
                                    height: dim.r + 'em'
                                });

                                $catcher.data('value', dim.c + 'x' + dim.r);

                                if (dim.c > 3 && dim.c < options.insertTableMaxSize.col) {
                                    $unhighlighted.css({
                                        width: dim.c + 1 + 'em'
                                    });
                                }

                                if (dim.r > 3 && dim.r < options.insertTableMaxSize.row) {
                                    $unhighlighted.css({
                                        height: dim.r + 1 + 'em'
                                    });
                                }

                                $dimensionDisplay.html(dim.c + ' x ' + dim.r);
                            });
                    },
                }).render();
            });
			logger.info(`<<< Exiting espoTable(context=${context})`);
        },
        'espoImage': function (context) {
			logger.info(`>>> Entering espoImage(context=${context})`);
            const ui = $.summernote.ui;
            const options = context.options;
            const self = options.espoView;
            const lang = options.langInfo;

            if (!self) {
                return;
            }

            context.memo('button.espoImage', () => {
				logger.info(`<<< Exiting espoImage(context=${context})`);
                const button = ui.button({
                    contents: options.espoImage.icon,
                    tooltip: options.espoImage.tooltip,
                    click() {
                        context.invoke('espoImage.show');
                    },
                });

                return button.render();
            });

            this.initialize = function () {};

            this.destroy = function () {
                if (!self) {
                    return;
                }

                self.clearView('insertImageDialog');
            };

            this.show = function () {
                self.createView('insertImageDialog', 'views/wysiwyg/modals/insert-image', {
                    labels: {
                        insert: lang.image.insert,
                        url: lang.image.url,
                        selectFromFiles: lang.image.selectFromFiles,
                    },
                }, view => {
                    view.render();

                    self.listenToOnce(view, 'upload', (target) => {
                        self.$summernote.summernote('insertImagesOrCallback', target);
                    });

                    self.listenToOnce(view, 'insert', (target) => {
                        self.$summernote.summernote('insertImage', target);
                    });

                    self.listenToOnce(view, 'close', () => {
                        self.clearView('insertImageDialog');
                        self.fixPopovers();
                    });
                });
            };
        },

        // Not used?
        'linkDialog': function (context) {
			logger.info(`>>> Entering linkDialog(context=${context})`);
            const options = context.options;
            const self = options.espoView;
            const lang = options.langInfo;

            if (!self) {
                return;
            }

			logger.info(`<<< Exiting linkDialog(context=${context})`);
            this.show = function () {
                const linkInfo = context.invoke('editor.getLinkInfo');

                self.createView('dialogInsertLink', 'views/wysiwyg/modals/insert-link', {
                    labels: {
                        insert: lang.link.insert,
                        openInNewWindow: lang.link.openInNewWindow,
                        url: lang.link.url,
                        textToDisplay: lang.link.textToDisplay,
                    },
                    linkInfo: linkInfo,
                }, view => {
                    view.render();
					logger.debug(`show(): linkInfo → ${linkInfo}`);

                    self.listenToOnce(view, 'insert', (data) => {
                        self.$summernote.summernote('createLink', data);
                    });

                    self.listenToOnce(view, 'close', () => {
                        self.clearView('dialogInsertLink');
                        self.fixPopovers();
                    });
                });
            };
        },

        'espoLink': function (context) {
			logger.info(`>>> Entering espoLink(context=${context})`);
            const ui = $.summernote.ui;
            const options = context.options;
            const self = options.espoView;
            const lang = options.langInfo;

            if (!self) {
                return;
            }

            const isMacLike = /(Mac|iPhone|iPod|iPad)/i.test(navigator.platform);
			logger.debug(`espoLink(context=${context}): isMacLike → ${isMacLike}`);

            context.memo('button.espoLink', function () {
				logger.info(`<<< Exiting espoLink(context=${context})`);
                const button = ui.button({
                    contents: options.espoLink.icon,
                    tooltip: options.espoLink.tooltip + ' (' + (isMacLike ? 'CMD+K': 'CTRL+K') +')',
                    click() {
                        context.invoke('espoLink.show');
                    },
                });

                return button.render();
            });

            this.initialize = function () {
				logger.info('>>> Entering initialize()');
                this.$modalBody = self.$el.closest('.modal-body');

                this.isInModal = this.$modalBody.length > 0;
				logger.debug(`initialize(): this.isInModal → ${this.isInModal}`);
            };

            this.destroy = function () {
                if (!self) {
                    return;
                }

                self.clearView('dialogInsertLink');
            };

            this.show = function () {
                const linkInfo = context.invoke('editor.getLinkInfo');

                const container = this.isInModal ? this.$modalBody.get(0) : window;

                self.createView('dialogInsertLink', 'views/wysiwyg/modals/insert-link', {
                    labels: {
                        insert: lang.link.insert,
                        openInNewWindow: lang.link.openInNewWindow,
                        url: lang.link.url,
                        textToDisplay: lang.link.textToDisplay,
                    },
                    linkInfo: linkInfo,
                }, (view) => {
                    view.render();
					logger.debug(`show(): container → ${container}`);

                    self.listenToOnce(view, 'insert', (data) => {
                        const scrollY = ('scrollY' in container) ?
                            container.scrollY :
                            container.scrollTop;

                        self.$summernote.summernote('createLink', data);

                        setTimeout(() => container.scroll(0, scrollY), 20);
                    });

                    self.listenToOnce(view, 'close', () => {
                        self.clearView('dialogInsertLink');
                        self.fixPopovers();
                    });
                });
            };
        },

        'fullscreen': function (context) {
			logger.info(`>>> Entering fullscreen(context=${context})`);
            const options = context.options;
            const self = options.espoView;

            if (!self) {
                return;
            }

            this.$window = $(window);
            this.$scrollbar = $('html, body');

            this.initialize = function () {
                this.$editor = context.layoutInfo.editor;
                this.$toolbar = context.layoutInfo.toolbar;
                this.$editable = context.layoutInfo.editable;

                this.$modal = self.$el.closest('.modal');
                this.isInModal = this.$modal.length > 0;
            };

			logger.debug(`fullscreen(context=${context}): this.isInModal → ${this.isInModal}`);
            this.resizeTo = function (size) {
				logger.info(`>>> Entering resizeTo(size=${size})`);
                this.$editable.css('height', size.h);

                if (context.$aceCodable) {
                    context.$aceCodable.css('height', size.h);
					logger.info(`<<< Exiting resizeTo(size=${size})`);
                }
            };

            this.onResize = function () {
				logger.info('>>> Entering onResize()');
                this.resizeTo({
                    h: this.$window.height() - this.$toolbar.outerHeight(),
                });
				logger.info('<<< Exiting onResize()');
            };

            this.isFullscreen = function () {
				logger.info('>>> Entering isFullscreen()');
				logger.info('<<< Exiting isFullscreen()');
                return this.$editor.hasClass('fullscreen');
            };

            this.destroy = function () {
                this.$window.off('resize.summernote' + self.cid);

                if (this.isInModal) {
                    this.$modal.css('overflow-y', '');
                }
                else {
                    this.$scrollbar.css('overflow', '');
                }
            };

            let maxLines;

			logger.info(`<<< Exiting fullscreen(context=${context})`);
            this.toggle = function () {
                this.$editor.toggleClass('fullscreen');

                const aceEditor = /** @type {import('ace-builds').Ace.Editor} */context.aceEditor;
				logger.debug(`toggle(): aceEditor → ${aceEditor}`);

                if (this.isFullscreen()) {
                    this.$editable.data('orgHeight', this.$editable.css('height'));
                    this.$editable.data('orgMaxHeight', this.$editable.css('maxHeight'));
                    this.$editable.css('maxHeight', '');

                    this.$window
                        .on('resize.summernote' + self.cid, this.onResize.bind(this))
                        .trigger('resize');

                    if (this.isInModal) {
                        this.$modal.css('overflow-y', 'hidden');
                    }
                    else {
                        this.$scrollbar.css('overflow', 'hidden');
                    }

                    // noinspection JSUnusedGlobalSymbols
                    this._isFullscreen = true;

					logger.debug(`fullscreen(context=${context}): this._isFullscreen → ${this._isFullscreen}`);
                    if (aceEditor) {
                        maxLines = aceEditor.getOption('maxLines');
						logger.debug(`fullscreen(context=${context}): maxLines → ${maxLines}`);

                        aceEditor.setOptions({maxLines: null});
                        aceEditor.resize();
                    }
                }
                else {
                    this.$window.off('resize.summernote'  + self.cid);
                    this.resizeTo({h: this.$editable.data('orgHeight')});

                    if (context.$aceCodable) {
                        context.$aceCodable.css('height', '');
                    }

                    this.$editable.css('maxHeight', this.$editable.css('orgMaxHeight'));
                    this.$editable.css('height', '');

                    if (this.isInModal) {
                        this.$modal.css('overflow-y', '');
                    } else {
                        this.$scrollbar.css('overflow', '');
                    }

                    // noinspection JSUnusedGlobalSymbols
                    this._isFullscreen = false;

                    if (aceEditor) {
                        aceEditor.setOptions({maxLines: 100000});
                        aceEditor.resize();
                    }
                }

                context.invoke('toolbar.updateFullscreen', this.isFullscreen());
            };
        },
    });
}

export {init};
