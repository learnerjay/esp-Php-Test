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
            this.createCustomView();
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
			logger.info(`>>> Entering Home(e=${e})`);
            this.handleShortcutKeyHome(e);
        },
        /** @this CalendarPage */
        'Numpad7': function (e) {
			logger.info(`>>> Entering Numpad7(e=${e})`);
            this.handleShortcutKeyHome(e);
			logger.info(`<<< Exiting Numpad7(e=${e})`);
        },
        /** @this CalendarPage */
        'Numpad4': function (e) {
			logger.info(`>>> Entering Numpad4(e=${e})`);
            this.handleShortcutKeyArrowLeft(e);
			logger.info(`<<< Exiting Numpad4(e=${e})`);
        },
        /** @this CalendarPage */
        'Numpad6': function (e) {
			logger.info(`>>> Entering Numpad6(e=${e})`);
            this.handleShortcutKeyArrowRight(e);
			logger.info(`<<< Exiting Numpad6(e=${e})`);
        },
        /** @this CalendarPage */
        'ArrowLeft': function (e) {
			logger.info(`>>> Entering ArrowLeft(e=${e})`);
            this.handleShortcutKeyArrowLeft(e);
        },
        /** @this CalendarPage */
        'ArrowRight': function (e) {
			logger.info(`>>> Entering ArrowRight(e=${e})`);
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
			logger.info(`>>> Entering Minus(e=${e})`);
            this.handleShortcutKeyMinus(e);
        },
        /** @this CalendarPage */
        'Equal': function (e) {
			logger.info(`>>> Entering Equal(e=${e})`);
            this.handleShortcutKeyPlus(e);
			logger.info(`<<< Exiting Equal(e=${e})`);
        },
        /** @this CalendarPage */
        'NumpadSubtract': function (e) {
			logger.info(`>>> Entering NumpadSubtract(e=${e})`);
            this.handleShortcutKeyMinus(e);
			logger.info(`<<< Exiting NumpadSubtract(e=${e})`);
        },
        /** @this CalendarPage */
        'NumpadAdd': function (e) {
			logger.info(`>>> Entering NumpadAdd(e=${e})`);
            this.handleShortcutKeyPlus(e);
			logger.info(`<<< Exiting NumpadAdd(e=${e})`);
        },
        /** @this CalendarPage */
        'Digit1': function (e) {
			logger.info(`>>> Entering Digit1(e=${e})`);
            this.handleShortcutKeyDigit(e, 1);
			logger.info(`<<< Exiting Digit1(e=${e})`);
        },
        /** @this CalendarPage */
        'Digit2': function (e) {
			logger.info(`>>> Entering Digit2(e=${e})`);
            this.handleShortcutKeyDigit(e, 2);
			logger.info(`<<< Exiting Digit2(e=${e})`);
        },
        /** @this CalendarPage */
        'Digit3': function (e) {
			logger.info(`>>> Entering Digit3(e=${e})`);
            this.handleShortcutKeyDigit(e, 3);
			logger.info(`<<< Exiting Digit3(e=${e})`);
        },
        /** @this CalendarPage */
        'Digit4': function (e) {
			logger.info(`>>> Entering Digit4(e=${e})`);
            this.handleShortcutKeyDigit(e, 4);
			logger.info(`<<< Exiting Digit4(e=${e})`);
        },
        /** @this CalendarPage */
        'Digit5': function (e) {
			logger.info(`>>> Entering Digit5(e=${e})`);
            this.handleShortcutKeyDigit(e, 5);
			logger.info(`<<< Exiting Digit5(e=${e})`);
        },
        /** @this CalendarPage */
        'Digit6': function (e) {
			logger.info(`>>> Entering Digit6(e=${e})`);
            this.handleShortcutKeyDigit(e, 6);
			logger.info(`<<< Exiting Digit6(e=${e})`);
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
		logger.info(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.mode = this.mode || this.options.mode || null;
        this.date = this.date || this.options.date || null;

		logger.debug(`setup(): this.mode → ${this.mode}`);
        if (!this.mode) {
            this.mode = this.getStorage().get('state', 'calendarMode') || null;
			logger.debug(`setup(): this.date → ${this.date}`);

            if (this.mode && this.mode.indexOf('view-') === 0) {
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
		logger.info('<<< Exiting setup()');
    }

    /**
     * @private
     */
    initWebSocket() {
		logger.info('>>> Entering initWebSocket()');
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
		logger.info('<<< Exiting initWebSocket()');
    }

    /**
     * @private
     */
    handleWebSocketUpdate() {
		logger.info('>>> Entering handleWebSocketUpdate()');
        this.getCalendarView()?.actionRefresh({suppressLoadingAlert: true});
		logger.info('<<< Exiting handleWebSocketUpdate()');
    }

    /**
     * @private
     */
    onSave() {
		logger.info('>>> Entering onSave()');
        if (!this.webSocketDebounceHelper) {
            return;
        }

        this.webSocketDebounceHelper.block()
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        this.$el.focus();
		logger.info('<<< Exiting afterRender()');
    }

    updateUrl(trigger) {
		logger.info(`>>> Entering updateUrl(trigger=${trigger})`);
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
		logger.info(`<<< Exiting updateUrl(trigger=${trigger})`);
    }

    /**
     * @private
     */
    setupCalendar() {
		logger.info('>>> Entering setupCalendar()');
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
			logger.debug(`setupCalendar(): viewName → ${viewName}`);

            this.listenTo(view, 'view', (date, mode) => {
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
    }

    /**
     * @private
     */
    setupTimeline() {
		logger.info('>>> Entering setupTimeline()');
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
			logger.debug(`setupTimeline(): viewName → ${viewName}`);

            this.listenTo(view, 'view', (date, mode) => {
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
    }

    updatePageTitle() {
		logger.info('>>> Entering updatePageTitle()');
        this.setPageTitle(this.translate('Calendar', 'scopeNames'));
		logger.info('<<< Exiting updatePageTitle()');
    }

    async createCustomView() {
		logger.info('>>> Entering createCustomView()');
        const view = new CalendarEditViewModal({
            afterSave: data => {
                this.mode = `view-${data.id}`;
                this.date = null;
				logger.debug(`createCustomView(): this.mode → ${this.mode}`);

                this.updateUrl(true);
				logger.debug(`createCustomView(): this.date → ${this.date}`);
            },
        });

		logger.debug(`createCustomView(): view → ${view}`);
        await this.assignView('modal', view);

        await view.render();
		logger.info('<<< Exiting createCustomView()');
    }

    async editCustomView() {
		logger.info('>>> Entering editCustomView()');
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
		logger.info('<<< Exiting editCustomView()');
    }

    /**
     * @private
     * @return {import('./calendar').default|import('./timeline').default}
     */
    getCalendarView() {
		logger.info('>>> Entering getCalendarView()');
		logger.info('<<< Exiting getCalendarView()');
        return this.getView('calendar');
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyHome(e) {
		logger.info(`>>> Entering handleShortcutKeyHome(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionToday();
		logger.info(`<<< Exiting handleShortcutKeyHome(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyArrowLeft(e) {
		logger.info(`>>> Entering handleShortcutKeyArrowLeft(e=${e})`);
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
		logger.info(`<<< Exiting handleShortcutKeyArrowLeft(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyArrowRight(e) {
		logger.info(`>>> Entering handleShortcutKeyArrowRight(e=${e})`);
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
		logger.info(`<<< Exiting handleShortcutKeyArrowRight(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyMinus(e) {
		logger.info(`>>> Entering handleShortcutKeyMinus(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (!this.getCalendarView().actionZoomOut) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionZoomOut();
		logger.info(`<<< Exiting handleShortcutKeyMinus(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyPlus(e) {
		logger.info(`>>> Entering handleShortcutKeyPlus(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (!this.getCalendarView().actionZoomIn) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().actionZoomIn();
		logger.info(`<<< Exiting handleShortcutKeyPlus(e=${e})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     * @param {Number} digit
     */
    handleShortcutKeyDigit(e, digit) {
		logger.info(`>>> Entering handleShortcutKeyDigit(e=${e},digit=${digit})`);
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
		logger.info(`<<< Exiting handleShortcutKeyDigit(e=${e},digit=${digit})`);
    }

    /**
     * @private
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyControlSpace(e) {
		logger.info(`>>> Entering handleShortcutKeyControlSpace(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (!this.getCalendarView().createEvent) {
            return;
        }

        e.preventDefault();

        this.getCalendarView().createEvent();
		logger.info(`<<< Exiting handleShortcutKeyControlSpace(e=${e})`);
    }
}

// noinspection JSUnusedGlobalSymbols
export default CalendarPage;
