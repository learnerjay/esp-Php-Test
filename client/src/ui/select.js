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

/** @module module:ui/select */

import Selectize from 'lib!selectize';
const logger = console;

/**
 * @typedef module:ui/select~Options
 * @type {Object}
 * @property {boolean} [selectOnTab=false] To select on tab.
 * @property {boolean} [matchAnyWord=false] To match any word when searching.
 * @property {function(string, module:ui/select~OptionItemsCallback): void} [load] Loads additional items
 *   when typing in search.
 * @property {function(string, module:ui/select~OptionItemFull): Number} [score] A score function scoring
 *   searched items.
 * @property {'value'|'text'|'$order'|'$score'} [sortBy='$order'] Item sorting.
 * @property {'asc'|'desc'} [sortDirection='asc'] Sort direction.
 * @property {function()} [onFocus] On-focus callback.
 * @property {
 *     function({value: string}): {
 *         text?: string,
 *         style?: 'default'|'danger'|'success'|'warning'|'info'|null,
 *         color?: string|null,
 *     }
 * } [itemHandler] Handles an item to override the label or add a style. As of v10.0.0.
 */

/**
 * @callback  module:ui/select~OptionItemsCallback
 * @param {module:ui/select~OptionItem[]} list An option item list.
 */

/**
 * @typedef module:ui/select~OptionItem
 * @type {Object}
 * @property {string} value A value.
 * @property {string} text A label.
 */

/**
 * @typedef module:ui/select~OptionItemFull
 * @type {Object}
 * @property {string} value A value.
 * @property {string} text A label.
 * @property {Number} $order An order index.
 */

/**
 * @module ui/select
 *
 * Important. The Selectize library is heavily customized to fix multitude of UIX issues.
 * Upgrading is not advisable. Consider forking.
 */
const Select = {
    /**
     * @param {Element|JQuery} element An element.
     * @param {module:ui/select~Options} [options] Options.
     */
    init: function (element, options = {}) {
		logger.info(`>>> Entering init(element=${element},options=${options})`);
        const score = options.score;
        const $el = $(element);

        options = Select.applyDefaultOptions(options || {});

        const plugins = [];
		logger.debug(`init(element=${element},options=${options}): options → ${options}`);

        Select.loadEspoSelectPlugin();

        plugins.push('espo_select');

        const itemClasses = {};

        const allowedValues = $el.children().toArray().map(item => {
            const value = item.getAttributeNode('value').value;

            if (item.classList) {
                itemClasses[value] = item.classList.toString();
            }

            return value;
        });

        let $relativeParent = null;
		logger.debug(`init(element=${element},options=${options}): allowedValues → ${allowedValues}`);

        const $modalBody = $el.closest('.modal-body');

        if ($modalBody.length) {
            $relativeParent = $modalBody;
        }

        /**
         *
         * @param {{value: string, text: string}} item
         * @return {{
         *     className: string,
         *     text: string,
         *     prefixElement?: HTMLElement,
         * }}
         */
        const prepareItem = item => {
            let className = itemClasses[item.value] ?? '';
            let text = item.text;
            let prefixElement;

            if (options.itemHandler) {
                const result = options.itemHandler({value: item.value});

                if (result.style) {
                    className = 'text-' + result.style;
                }

                if (result.text != null) {
                    text = result.text;
                }

                if (result.color !== undefined) {
                    prefixElement = document.createElement('span');
                    prefixElement.className = 'color-icon fas fa-square text-soft';
					logger.debug(`init(element=${element},options=${options}): prefixElement → ${prefixElement}`);
					logger.debug(`init(element=${element},options=${options}): prefixElement.className → ${prefixElement.className}`);

                    if (result.color) {
                        prefixElement.style.color = result.color;
                    }
                }
            }

            return {className, text, prefixElement};
        };

        // noinspection JSUnusedGlobalSymbols
        const selectizeOptions = {
            sortField: [{field: options.sortBy, direction: options.sortDirection}],
            load: options.load,
            loadThrottle: 1,
            plugins: plugins,
            highlight: false,
            selectOnTab: options.selectOnTab,
            copyClassesToDropdown: false,
            allowEmptyOption: allowedValues.includes(''),
            showEmptyOptionInDropdown: true,
            $relativeParent: $relativeParent,
            render: {
                item: function (data) {
					logger.info(`>>> Entering item(data=${data})`);
                    const item = prepareItem(data);

                    const div = document.createElement('div');
						logger.debug(`item(data=${data}): div → ${div}`);
						logger.debug(`item(data=${data}): div.textContent → ${div.textContent}`);
                        div.className = item.className;
						logger.debug(`item(data=${data}): div.className → ${div.className}`);
                        div.classList.add('item');
                        div.textContent = item.text;

                    if (item.prefixElement && data.text !== '') {
                        div.prepend(item.prefixElement);
                    }

					logger.info(`<<< Exiting item(data=${data})`);
                    return div.outerHTML;
                },
                option: function (data) {
					logger.info(`>>> Entering option(data=${data})`);
                    const item = prepareItem(data);

                    const div = document.createElement('div');
					logger.debug(`option(data=${data}): div → ${div}`);
					logger.debug(`option(data=${data}): div.textContent → ${div.textContent}`);
					logger.debug(`option(data=${data}): div.innerHTML → ${div.innerHTML}`);
                    div.className = item.className;
					logger.debug(`option(data=${data}): div.className → ${div.className}`);
                    div.classList.add('option');

                    div.textContent = item.text;
                    div.setAttribute('data-value', data.value);

                    if (data.value === '') {
                        div.classList.add('selectize-dropdown-emptyoptionlabel')
                    }

                    if (data.text === '') {
                        div.innerHTML = '&nbsp;';
                    }

                    if (item.prefixElement && data.text !== '') {
                        div.prepend(item.prefixElement);
                    }

					logger.info(`<<< Exiting option(data=${data})`);
                    return div.outerHTML;
                },
            },
            onDelete: function (values) {
				logger.info(`>>> Entering onDelete(values=${values})`);
                while (values.length) {
                    this.removeItem(values.pop(), true);
                }

                // noinspection JSUnresolvedReference
                this.showInput();
                this.positionDropdown();
                this.refreshOptions(true);
				logger.info(`<<< Exiting onDelete(values=${values})`);
            },
        };

        if (options.onFocus) {
            selectizeOptions.onFocus = function () {
                options.onFocus();
            };
        }

        if (!options.matchAnyWord) {
            /** @this Selectize */
            selectizeOptions.score = function (search) {
				logger.info(`>>> Entering score(search=${search})`);
                // noinspection JSUnresolvedReference
                const score = this.getScoreFunction(search);

                search = search.toLowerCase();

				logger.debug(`score(search=${search}): search → ${search}`);
                return function (item) {
                    if (item.text.toLowerCase().indexOf(search) === 0) {
                        return score(item);
                    }

					logger.info(`<<< Exiting score(search=${search})`);
                    return 0;
                };
            };
        }

        if (options.matchAnyWord) {
            /** @this Selectize */
            selectizeOptions.score = function (search) {
                // noinspection JSUnresolvedReference
                const score = this.getScoreFunction(search);

                search = search.toLowerCase();

                return function (item) {
                    const text = item.text.toLowerCase();

                    if (
                        !text.split(' ').find(item => item.startsWith(search)) &&
                        !text.startsWith(search)
                    ) {
                        return 0;
                    }

                    return score(item);
                };
            };
        }

        if (options.score) {

            selectizeOptions.score = function (search) {
                return function (item) {
                    return score(search, item);
                };
            };
        }

        $el.selectize(selectizeOptions);
		logger.info(`<<< Exiting init(element=${element},options=${options})`);
    },

    /**
     * Focus.
     *
     * @param {Element|JQuery} element An element.
     * @param {{noTrigger?: boolean}} [options] Options.
     */
    focus: function (element, options) {
		logger.info(`>>> Entering focus(element=${element},options=${options})`);
        const $el = $(element);

        options = options || {};

        if (
            !$el[0] ||
            !$el[0].selectize
        ) {
            return;
        }

        const selectize = $el[0].selectize;
		logger.debug(`focus(element=${element},options=${options}): selectize.focusNoTrigger → ${selectize.focusNoTrigger}`);

        if (options.noTrigger) {
            selectize.focusNoTrigger = true;
        }

        selectize.focus();

        if (options.noTrigger) {
            setTimeout(() => selectize.focusNoTrigger = false, 100);
			logger.info(`<<< Exiting focus(element=${element},options=${options})`);
        }
    },

    /**
     * Set options.
     * @todo Side effects may occur if called multiple times. Workaround is to clone and re-initialize. To be fixed.
     *
     * @param {Element|JQuery} element An element.
     * @param {{value: string, text: string}[]} options Options.
     */
    setOptions: function (element, options) {
		logger.info(`>>> Entering setOptions(element=${element},options=${options})`);
        const $el = $(element);

        const selectize = $el.get(0).selectize;
		logger.debug(`setOptions(element=${element},options=${options}): selectize → ${selectize}`);

        selectize.clearOptions(true);
        selectize.load(callback => {
			logger.info(`<<< Exiting setOptions(element=${element},options=${options})`);
            callback(
                options.map(item => {
                    return {
                        value: item.value,
                        text: item.text || item.label,
                    };
                })
            );
        });
    },

    /**
     * Set value.
     *
     * @param {HTMLElement|JQuery} element An element.
     * @param {string} value A value.
     */
    setValue: function (element, value) {
        if (!(element instanceof HTMLElement)) {
            element = $(element).get(0);
        }

        const selectize = element.selectize;

        selectize.setValue(value, true);
    },

    /**
     * Destroy.
     *
     * @param {HTMLElement|JQuery} element An element.
     */
    destroy: function (element) {
		logger.info(`>>> Entering destroy(element=${element})`);
        if (!element) {
            return;
        }

        if (!(element instanceof HTMLElement)) {
            element = $(element).get(0);
        }

		logger.debug(`destroy(element=${element}): element → ${element}`);
        if (!element || !element.selectize) {
            return;
        }

        element.selectize.destroy();
		logger.info(`<<< Exiting destroy(element=${element})`);
    },

    /**
     * @private
     * @param {module:ui/select~Options} options
     * @return {module:ui/select~Options}
     */
    applyDefaultOptions: function (options) {
		logger.info(`>>> Entering applyDefaultOptions(options=${options})`);
        options = Espo.Utils.clone(options);

		logger.debug(`applyDefaultOptions(options=${options}): options → ${options}`);
        const defaults = {
            selectOnTab: false,
            matchAnyWord: false,
            sortBy: '$order',
            sortDirection: 'asc',
        };

        for (const key in defaults) {
            if (key in options) {
                continue;
            }

            options[key] = defaults[key];
        }

		logger.info(`<<< Exiting applyDefaultOptions(options=${options})`);
        return options;
    },

    /**
     * @private
     */
    loadEspoSelectPlugin: function () {
		logger.info('>>> Entering loadEspoSelectPlugin()');
        if ('espo_select' in Selectize.plugins) {
            return;
        }

        const IS_MAC = /Mac/.test(navigator.userAgent);
		logger.debug(`loadEspoSelectPlugin(): IS_MAC → ${IS_MAC}`);
        const KEY_BACKSPACE = 8;

        Selectize.define('espo_select', function () {
            const self = this;

            this.setup = (function () {
                const original = self.setup;

                return function () {
                    original.apply(this, arguments);

                    self.selectedValue = self.items[0];
					logger.debug(`loadEspoSelectPlugin(): self.selectedValue → ${self.selectedValue}`);

                    self.$dropdown
                        .on('mouseup', '[data-selectable]', function () {
                            $(document).off('mouseup.select');

                            return self.onOptionSelect.apply(self, arguments);
                        });

                    self.$dropdown
                        .on('mousedown', '[data-selectable]', function () {
                            // Prevent issue when down inside, up outside.
                            $(document).one('mouseup.select', function () {
                                self.focusOnControlSilently();
                            });
                        });


                    self.$control_input.css({'width': '4px'});
                };
            })();

            this.focusOnControlSilently = function () {
				logger.info('>>> Entering focusOnControlSilently()');
                self.preventReOpenOnFocus = true;
                self.$control_input[0].focus();
                self.preventReOpenOnFocus = false;
				logger.info('<<< Exiting focusOnControlSilently()');
            };

			logger.debug(`loadEspoSelectPlugin(): self.preventReOpenOnFocus → ${self.preventReOpenOnFocus}`);
            /*this.positionDropdown = (function () {
                let original = self.positionDropdown;

                return function () {
                    original.apply(this, arguments);

                    this.$dropdown.css({margin: 'unset'});
                };
            })();*/

            this.refreshOptions = (function () {
                const original = self.refreshOptions;

                return function () {
                    if (self.focusNoTrigger) {
                        original.apply(this, [false]);
                        return;
                    }

                    original.apply(this, arguments);
                };
            })();

            this.blur = (function () {
                const original = self.blur;

                return function () {
                    // Prevent closing on mouse down.
                    if (self.preventClose) {
                        return;
                    }

                    original.apply(this, arguments);
                };
            })();

            this.close = (function () {
                const original = self.close;

                return function () {
                    if (self.preventClose) {
                        return;
                    }

                    original.apply(this, arguments);
                };
            })();

            this.onOptionSelect = (function () {
                const original = self.onOptionSelect;

                return function (e) {
                    if (e.type === 'mousedown' || e.type === 'click') {
                        self.preventClose = true;
						logger.debug(`loadEspoSelectPlugin(): self.preventClose → ${self.preventClose}`);
                        setTimeout(() => self.preventClose = false, 100);

                        return;
                    }

                    self.preventClose = false;

                    if (e.type === 'mouseup') {
                        setTimeout(() => self.focusOnControlSilently(), 50);
                    }

                    original.apply(this, arguments);

                    self.selectedValue = $(e.currentTarget).attr('data-value');
                };
            })();

            this.open = (function() {
                const original = self.open;

                return function () {
                    const toProcess = !(self.isLocked || self.isOpen);

                    original.apply(this, arguments);

                    if (!toProcess) {
                        return;
                    }

                    const $dropdownContent = self.$dropdown.children().first();
                    const $selected = $dropdownContent.find('.selected');

                    if (!$selected.length) {
                        return;
                    }

                    let scrollTo = $selected.get(0).offsetTop - $dropdownContent.get(0).clientHeight;
                    scrollTo = scrollTo >= 0 ? scrollTo : 0;

                    $dropdownContent
                        .find('.selectize-dropdown-content')
                        .scrollTop(scrollTo);
                };
            })();

            this.onMouseDown = (function() {
                const original = self.onMouseDown;

                return function (e) {
                    // Prevent flicking when clicking on input.
                    if (!self.isOpen && !self.isInputHidden && self.$control_input.val()) {
                        return;
                    }

                    if (self.isOpen) {
                        self.closedByMouseDown = true;
						logger.debug(`loadEspoSelectPlugin(): self.closedByMouseDown → ${self.closedByMouseDown}`);
                    }

                    return original.apply(this, arguments);
                };
            })();

            this.onFocus = (function() {
                const original = self.onFocus;

                return function (e) {
                    if (self.preventReOpenOnFocus) {
                        return;
                    }

                    if (self.closedByMouseDown) {
                        self.closedByMouseDown = false;

                        return;
                    }

                    self.closedByMouseDown = false;

                    return original.apply(this, arguments);
                };
            })();

            this.restoreSelectedValue = function () {
				logger.info('>>> Entering restoreSelectedValue()');
                if (this.preventRevertLoop) {
                    return;
                }

                this.preventRevertLoop = true;
                setTimeout(() => this.preventRevertLoop = false, 10);
				logger.debug(`loadEspoSelectPlugin(): this.preventRevertLoop → ${this.preventRevertLoop}`);

                this.setValue(this.selectedValue, true);
				logger.debug(`restoreSelectedValue(): this.preventRevertLoop → ${this.preventRevertLoop}`);
            };

            this.onBlur = (function() {
                const original = self.onBlur;

                return function () {
                    // Prevent closing on mouse down.
                    if (self.preventClose) {
                        return;
                    }

                    self.restoreSelectedValue();

                    self.$control_input.css({width: '4px'});

                    return original.apply(this, arguments);
                };
            })();

            this.onKeyDown = (function() {
                const original = self.onKeyDown;

                return function (e) {
                    if (IS_MAC ? e.metaKey : e.ctrlKey) {
                        if (!self.items.length) {
                            self.restoreSelectedValue();
                            self.focus();
                        }

                        return;
                    }

                    if (e.code === 'Escape') {
                        if (self.isOpen || !self.isInputHidden) {
                            e.stopPropagation();
                        }

                        if (self.isOpen) {
                            self.close();
                        }

                        if (!self.isInputHidden) {
                            self.hideInput();
                        }

                        self.addItem(this.selectedValue, true);
                    }

                    if (self.isFull() || self.isInputHidden) {
                        if (
                            e.key.length === 1 &&
                            (
                                e.code.match(/Key[A-Z]/i) ||
                                e.key.match(/[0-9]/) ||
                                RegExp(/^\p{L}/, 'u').test(e.key) // is letter
                            )
                        ) {
                            const keyCode = e.keyCode;
                            e.keyCode = KEY_BACKSPACE;
                            self.deleteSelection(e);
                            e.keyCode = keyCode;

                            self.$control_input.width(15);
                        }
                    }

                    return original.apply(this, arguments);
                };
            })();

            this.positionDropdown = (function() {
                const POSITION = {
                    top: 'top',
                    bottom: 'bottom',
                };

                return function() {
                    const $control = self.$control;

                    const offset = this.settings.dropdownParent === 'body' ?
                        $control.offset() :
                        $control.position();

                    offset.top += $control.outerHeight(true);

                    const dropdownHeight = self.$dropdown.prop('scrollHeight') + 5;
                    const controlPosTop = self.$control.get(0).getBoundingClientRect().top;
                    const wrapperHeight = self.$wrapper.height();

                    const controlPosBottom = self.$control.get(0).getBoundingClientRect().bottom;

                    const boundaryTop = !this.settings.$relativeParent ? 0 :
                        this.settings.$relativeParent.get(0).getBoundingClientRect().top;

                    const position =
                        controlPosTop + dropdownHeight + wrapperHeight > window.innerHeight &&
                        controlPosBottom - dropdownHeight - wrapperHeight >= boundaryTop ?
                            POSITION.top :
                            POSITION.bottom;

                    const styles = {
                        width: $control.outerWidth(),
                        left: offset.left,
                    };

                    if (position === POSITION.top) {
                        Object.assign(styles, {
                            bottom: offset.top,
                            top: 'unset',
                            margin: '0 0 0 0',
                        });

                        self.$dropdown.addClass('selectize-position-top');
                    } else {
                        Object.assign(styles, {
                            top: offset.top,
                            bottom: 'unset',
                            margin: '0 0 0 0',
                        });

                        self.$dropdown.removeClass('selectize-position-top');
                    }

                    self.$dropdown.css(styles);
                }
            })();
        });
		logger.info('<<< Exiting loadEspoSelectPlugin()');
    },
};

export default Select;
