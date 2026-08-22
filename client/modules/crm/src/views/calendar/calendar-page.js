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

import View from 'view';
import CalendarEditViewModal from 'crm:views/calendar/modals/edit-view';
import {inject} from 'di';
import ShortcutManager from 'helpers/site/shortcut-manager';
import DebounceHelper from 'helpers/util/debounce';
import WebSocketManager from 'web-socket-manager';
import Utils from 'utils';
const logger = console;

class CalendarPage extends View {

    template = 'crm:calendar/calendar-page'

    //el = '#main'

    fullCalendarModeList = [
        'month',
        'agendaWeek',
        'agendaDay',
        'basicWeek',
        'basicDay',
        'listWeek',
    ]

    events = {
        /** @this CalendarPage */
        'click [data-action="createCustomView"]': function () {
			logger.debug('>>> Entering function()');
            this.createCustomView();
			logger.debug('<<< Exiting function()');
        },
        /** @this CalendarPage */
        'click [data-action="editCustomView"]': function () {
            this.editCustomView();
        },
    }

    /**
     * @private
     * @type {ShortcutManager}
     */
    @inject(ShortcutManager)
    shortcutManager

    /**
     * @private
     * @type {DebounceHelper|null}
     */
    webSocketDebounceHelper = null

    /**
     * @private
     * @type {number}
     */
    webSocketDebounceInterval = 500

    /**
     * @private
     * @type {number}
     */
    webSocketBlockInterval = 1000

    /**
     * @private
     * @type {WebSocketManager}
     */
    @inject(WebSocketManager)
    webSocketManager

    /**
     * A shortcut-key => action map.
     *
     * @protected
     * @type {?Object.<string, function (KeyboardEvent): void>}
     */
    shortcutKeys = {
        /** @this CalendarPage */
        'Home': function (e) {
            this.handleShortcutKeyHome(e);
        },
        /** @this CalendarPage */
        'Numpad7': function (e) {
            this.handleShortcutKeyHome(e);
        },
        /** @this CalendarPage */
        'Numpad4': function (e) {
            this.handleShortcutKeyArrowLeft(e);
        },
        /** @this CalendarPage */
        'Numpad6': function (e) {
            this.handleShortcutKeyArrowRight(e);
        },
        /** @this CalendarPage */
        'ArrowLeft': function (e) {
            this.handleShortcutKeyArrowLeft(e);
        },
        /** @this CalendarPage */
        'ArrowRight': function (e) {
            this.handleShortcutKeyArrowRight(e);
        },
        /** @this CalendarPage */
        'Control+ArrowLeft': function (e) {
            this.handleShortcutKeyArrowLeft(e);
        },
        /** @this CalendarPage */
        'Control+ArrowRight': function (e) {
            this.handleShortcutKeyArrowRight(e);
        },
        /** @this CalendarPage */
        'Minus': function (e) {
            this.handleShortcutKeyMinus(e);
        },
        /** @this CalendarPage */
        'Equal': function (e) {
            this.handleShortcutKeyPlus(e);
        },
        /** @this CalendarPage */
        'NumpadSubtract': function (e) {
            this.handleShortcutKeyMinus(e);
        },
        /** @this CalendarPage */
        'NumpadAdd': function (e) {
            this.handleShortcutKeyPlus(e);
        },
        /** @this CalendarPage */
        'Digit1': function (e) {
            this.handleShortcutKeyDigit(e, 1);
        },
        /** @this CalendarPage */
        'Digit2': function (e) {
            this.handleShortcutKeyDigit(e, 2);
        },
        /** @this CalendarPage */
        'Digit3': function (e) {
            this.handleShortcutKeyDigit(e, 3);
        },
        /** @this CalendarPage */
        'Digit4': function (e) {
            this.handleShortcutKeyDigit(e, 4);
        },
        /** @this CalendarPage */
        'Digit5': function (e) {
            this.handleShortcutKeyDigit(e, 5);
        },
        /** @this CalendarPage */
        'Digit6': function (e) {
            this.handleShortcutKeyDigit(e, 6);
        },
        /** @this CalendarPage */
        'Control+Space': function (e) {
            this.handleShortcutKeyControlSpace(e);
        },
    }

    /**
     * @param {{
     *     userId?: string,
     *     userName?: string|null,
     *     mode?: string|null,
     *     date?: string|null,
     * }} options
     */
    constructor(options) {
        super(options);
		logger.debug(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.mode = this.mode || this.options.mode || null;
        this.date = this.date || this.options.date || null;

        if (!this.mode) {
            this.mode = this.getStorage().get('state', 'calendarMode') || null;
			logger.debug(`setup(): this.mode → ${this.mode}`);

            if (this.mode && this.mode.indexOf('view-') === 0) {
				logger.debug(`setup(): this.date → ${this.date}`);
                const viewId = this.mode.slice(5);
				logger.debug(`setup(): viewId → ${viewId}`);
                const calendarViewDataList = this.getPreferences().get('calendarViewDataList') || [];
				logger.debug(`setup(): calendarViewDataList → ${calendarViewDataList}`);
                let isFound = false;

                calendarViewDataList.forEach(item => {
                    if (item.id === viewId) {
                        isFound = true;
                    }
                });

                if (!isFound) {
                    this.mode = null;
                }

                if (this.options.userId) {
                    this.mode = null;
                }
            }
        }

        this.shortcutManager.add(this, this.shortcutKeys);

        this.on('remove', () => {
            this.shortcutManager.remove(this);
        });

        if (!this.mode || ~this.fullCalendarModeList.indexOf(this.mode) || this.mode.indexOf('view-') === 0) {
            this.setupCalendar();
        } else if (this.mode === 'timeline') {
            this.setupTimeline();
        }
        this.initWebSocket();
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @private
     */
    initWebSocket() {
		logger.debug('>>> Entering initWebSocket()');
        if (this.options.userId && this.getUser().id !== this.options.userId) {
            return;
        }

        this.webSocketDebounceHelper = new DebounceHelper({
            interval: this.webSocketDebounceInterval,
            blockInterval: this.webSocketBlockInterval,
            handler: () => this.handleWebSocketUpdate(),
        });

        if (!this.webSocketManager.isEnabled()) {
            const testHandler = () => this.webSocketDebounceHelper.process();

            this.on('remove', () => window.removeEventListener('calendar-update', testHandler));

            // For testing purpose.
            window.addEventListener('calendar-update', testHandler);

            return;
        }

        this.webSocketManager.subscribe('calendarUpdate', () => this.webSocketDebounceHelper.process());

        this.on('remove', () => this.webSocketManager.unsubscribe('calendarUpdate'));
		logger.debug('<<< Exiting initWebSocket()');
    }

    /**
     * @private
     */
    handleWebSocketUpdate() {
		logger.debug('>>> Entering handleWebSocketUpdate()');
        this.getCalendarView()?.actionRefresh({suppressLoadingAlert: true});
		logger.debug('<<< Exiting handleWebSocketUpdate()');
    }

    /**
     * @private
     */
    onSave() {
		logger.debug('>>> Entering onSave()');
        if (!this.webSocketDebounceHelper) {
            return;
        }

        this.webSocketDebounceHelper.block()
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.$el.focus();
		logger.debug('<<< Exiting afterRender()');
    }

    updateUrl(trigger) {
		logger.debug(`>>> Entering updateUrl(trigger=${trigger})`);
        let url = '#Calendar/show';

		logger.debug(`updateUrl(trigger=${trigger}): url → ${url}`);
        if (this.mode || this.date) {
            url += '/';
        }

        if (this.mode) {
            url += 'mode=' + this.mode;
        }

        if (this.date) {
            url += '&date=' + this.date;
        }

        if (this.options.userId) {
            url += '&userId=' + this.options.userId;

            if (this.options.userName) {
                url += '&userName=' + encodeURIComponent(this.options.userName);
            }
        }

        this.getRouter().navigate(url, {trigger: trigger});
		logger.debug(`<<< Exiting updateUrl(trigger=${trigger})`);
    }

    /**
     * @private
     */
    setupCalendar() {
		logger.debug('>>> Entering setupCalendar()');
        const viewName = this.getMetadata().get(['clientDefs', 'Calendar', 'calendarView']) ||
            'crm:views/calendar/calendar';

        this.createView('calendar', viewName, {
            date: this.date,
            userId: this.options.userId,
            userName: this.options.userName,
            mode: this.mode,
            fullSelector: '#main > .calendar-container',
            onSave: () => this.onSave(),
        }, view => {
            let initial = true;

            this.listenTo(view, 'view', (date, mode) => {
				logger.debug(`setupCalendar(): viewName → ${viewName}`);
                this.date = date;
                this.mode = mode;
				logger.debug(`setupCalendar(): this.date → ${this.date}`);

                if (!initial) {
					logger.debug(`setupCalendar(): this.mode → ${this.mode}`);
                    this.updateUrl();
                }

                initial = false;
            });

            this.listenTo(view, 'change:mode', (mode, refresh) => {
                this.mode = mode;

                if (!this.options.userId) {
                    this.getStorage().set('state', 'calendarMode', mode);
                }

                if (refresh) {
                    this.updateUrl(true);

                    return;
                }

                if (!~this.fullCalendarModeList.indexOf(mode)) {
                    this.updateUrl(true);
                }

                this.$el.focus();
            });
        });
		logger.debug('<<< Exiting setupCalendar()');
    }

    /**
     * @private
     */
    setupTimeline() {
		logger.debug('>>> Entering setupTimeline()');
        const viewName = this.getMetadata().get(['clientDefs', 'Calendar', 'timelineView']) ||
            'crm:views/calendar/timeline';

        this.createView('calendar', viewName, {
            date: this.date,
            userId: this.options.userId,
            userName: this.options.userName,
            fullSelector: '#main > .calendar-container',
            onSave: () => this.onSave(),
        }, view => {
            let initial = true;

            this.listenTo(view, 'view', (date, mode) => {
				logger.debug(`setupTimeline(): viewName → ${viewName}`);
                this.date = date;
                this.mode = mode;
				logger.debug(`setupTimeline(): this.date → ${this.date}`);

                if (!initial) {
					logger.debug(`setupTimeline(): this.mode → ${this.mode}`);
                    this.updateUrl();
                }

                initial = false;
            });

            this.listenTo(view, 'change:mode', mode => {
                this.mode = mode;

                if (!this.options.userId) {
                    this.getStorage().set('state', 'calendarMode', mode);
                }

                this.updateUrl(true);
            });
        });
		logger.debug('<<< Exiting setupTimeline()');
    }

    updatePageTitle() {
		logger.debug('>>> Entering updatePageTitle()');
        this.setPageTitle(this.translate('Calendar', 'scopeNames'));
		logger.debug('<<< Exiting updatePageTitle()');
    }

    async createCustomView() {
		logger.debug('>>> Entering createCustomView()');
        const view = new CalendarEditViewModal({
            afterSave: data => {
                this.mode = `view-${data.id}`;
                this.date = null;

                this.updateUrl(true);
            },
        });
		logger.debug(`createCustomView(): this.date → ${this.date}`);
		logger.debug(`createCustomView(): this.mode → ${this.mode}`);
		logger.debug(`createCustomView(): view → ${view}`);

        await this.assignView('modal', view);

        await view.render();
		logger.debug('<<< Exiting createCustomView()');
    }

    async editCustomView() {
		logger.debug('>>> Entering editCustomView()');
        const viewId = this.getCalendarView().viewId;

		logger.debug(`editCustomView(): viewId → ${viewId}`);
        if (!viewId) {
            return;
        }
        const view = new CalendarEditViewModal({
            id: viewId,
            afterSave: () => {
                this.getCalendarView().setupMode();
                this.getCalendarView().reRender();
            },
            afterRemove: () => {
                this.mode = null;
                this.date = null;
				logger.debug(`editCustomView(): this.mode → ${this.mode}`);

                this.updateUrl(true);
				logger.debug(`editCustomView(): this.date → ${this.date}`);
            },
        });

		logger.debug(`editCustomView(): view → ${view}`);
        await this.assignView('modal', view);

        await view.render();
		logger.debug('<<< Exiting editCustomView()');
    }

    /**
     * @private
     * @return {import('./calendar').default|import('./timeline').default}
     */
    getCalendarView() {
		logger.debug('>>> Entering getCalendarView()');
		logger.debug('<<< Exiting getCalendarView()');
        return this.getView('calendar');
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyHome(e) {
		logger.debug(`>>> Entering handleShortcutKeyHome(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionToday();
		logger.debug(`<<< Exiting handleShortcutKeyHome(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyArrowLeft(e) {
		logger.debug(`>>> Entering handleShortcutKeyArrowLeft(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (
            e.target instanceof HTMLElement &&
            e.target.parentElement instanceof HTMLLIElement
        ) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionPrevious();
		logger.debug(`<<< Exiting handleShortcutKeyArrowLeft(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyArrowRight(e) {
		logger.debug(`>>> Entering handleShortcutKeyArrowRight(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (
            e.target instanceof HTMLElement &&
            e.target.parentElement instanceof HTMLLIElement
        ) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionNext();
		logger.debug(`<<< Exiting handleShortcutKeyArrowRight(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyMinus(e) {
		logger.debug(`>>> Entering handleShortcutKeyMinus(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (!this.getCalendarView().actionZoomOut) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionZoomOut();
		logger.debug(`<<< Exiting handleShortcutKeyMinus(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyPlus(e) {
		logger.debug(`>>> Entering handleShortcutKeyPlus(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (!this.getCalendarView().actionZoomIn) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionZoomIn();
		logger.debug(`<<< Exiting handleShortcutKeyPlus(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     * @param {Number} digit
     */
    handleShortcutKeyDigit(e, digit) {
		logger.debug(`>>> Entering handleShortcutKeyDigit(e=${e},digit=${digit})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        const modeList = this.getCalendarView().hasView('modeButtons') ?
            this.getCalendarView()
                .getModeButtonsView()
                .getModeDataList(true)
                .map(item => item.mode) :
				logger.debug(`handleShortcutKeyDigit(e=${e},digit=${digit}): modeList → ${modeList}`);
            this.getCalendarView().modeList;

        const mode = modeList[digit - 1];

        if (!mode) {
            return;
        }

        e.preventDefault();

        if (mode === this.mode) {
            this.getCalendarView().actionRefresh();

            return;
        }

        this.getCalendarView().selectMode(mode);
		logger.debug(`<<< Exiting handleShortcutKeyDigit(e=${e},digit=${digit})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyControlSpace(e) {
		logger.debug(`>>> Entering handleShortcutKeyControlSpace(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (!this.getCalendarView().createEvent) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().createEvent();
		logger.debug(`<<< Exiting handleShortcutKeyControlSpace(e=${e})`);
    }
}

// noinspection JSUnusedGlobalSymbols
export default CalendarPage;
