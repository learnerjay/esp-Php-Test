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

/** @module modules/crm/views/calendar/calendar */

import View from 'view';
import moment from 'moment';
import * as FullCalendar from 'fullcalendar';
import RecordModal from 'helpers/record-modal';
const logger = console;

/**
 * @typedef {import('@fullcalendar/core/internal-common.js').EventImpl} EventImpl
 */

/**
 * @typedef {import('@fullcalendar/core/internal-common.d.ts').CalendarOptions} CalendarOptions
 */

/**
 * @typedef {import('@fullcalendar/interaction/index.d.ts').ExtraListenerRefiners} ExtraListenerRefiners
 */

class CalendarView extends View {

    template = 'crm:calendar/calendar'

    eventAttributes = []
    colors = {}

    /**
     * @private
     * @type {string[]}
     */
    allDayScopeList

    /**
     * @private
     * @type {string[]}
     */
    scopeList = ['Meeting', 'Call', 'Task']

    /**
     * @private
     * @type {string[]}
     */
    onlyDateScopeList

    /**
     * @private
     * @type {string[]}
     */
    enabledScopeList

    header = true
    modeList = []
    fullCalendarModeList = [
        'month',
        'agendaWeek',
        'agendaDay',
        'basicWeek',
        'basicDay',
        'listWeek',
    ]
    defaultMode = 'agendaWeek'
    slotDuration = 30
    scrollToNowSlots = 6;
    scrollHour = 6
    titleFormat = {
        month: 'MMMM YYYY',
        week: 'MMMM YYYY',
        day: 'dddd, MMMM D, YYYY',
    }
    rangeSeparator = ' – '

    /** @private */
    fetching = false

    modeViewMap = {
        month: 'dayGridMonth',
        agendaWeek: 'timeGridWeek',
        agendaDay: 'timeGridDay',
        basicWeek: 'dayGridWeek',
        basicDay: 'dayGridDay',
        listWeek: 'listWeek',
    }

    extendedProps = [
        'scope',
        'recordId',
        'dateStart',
        'dateEnd',
        'dateStartDate',
        'dateEndDate',
        'status',
        'originalColor',
        'duration',
        'allDayCopy',
    ]

    /** @type {FullCalendar.Calendar} */
    calendar

    events = {
        /** @this CalendarView */
        'click button[data-action="prev"]': function () {
			logger.debug('>>> Entering function()');
            this.actionPrevious();
			logger.debug('<<< Exiting function()');
        },
        /** @this CalendarView */
        'click button[data-action="next"]': function () {
            this.actionNext();
        },
        /** @this CalendarView */
        'click button[data-action="today"]': function () {
            this.actionToday();
        },
        /** @this CalendarView */
        'click [data-action="mode"]': function (e) {
            const mode = $(e.currentTarget).data('mode');

            this.selectMode(mode);
        },
        /** @this CalendarView */
        'click [data-action="refresh"]': function () {
            this.actionRefresh();
        },
        /** @this CalendarView */
        'click [data-action="toggleScopeFilter"]': function (e) {
            const $target = $(e.currentTarget);
            const filterName = $target.data('name');
			logger.debug(`function(e=${e}): filterName → ${filterName}`);

            const $check = $target.find('.filter-check-icon');

            if ($check.hasClass('hidden')) {
                $check.removeClass('hidden');
            } else {
                $check.addClass('hidden');
            }

            e.stopPropagation(e);

            this.toggleScopeFilter(filterName);
        },
    }


    /**
     * @param {{
     *     userId?: string,
     *     userName?: string|null,
     *     mode?: string|null,
     *     date?: string|null,
     *     scrollToNowSlots?: boolean,
     *     $container?: JQuery,
     *     suppressLoadingAlert?: boolean,
     *     slotDuration?: number,
     *     scrollHour?: number,
     *     teamIdList?: string[],
     *     containerSelector?: string,
     *     height?: number,
     *     enabledScopeList?: string[],
     *     header?: boolean,
     *     onSave?: function(),
     * }} options
     */
    constructor(options) {
        super(options);
		logger.debug(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            mode: this.mode,
            header: this.header,
            isCustomViewAvailable: this.isCustomViewAvailable,
            isCustomView: this.isCustomView,
            todayLabel: this.translate('Today', 'labels', 'Calendar'),
            todayLabelShort: this.translate('Today', 'labels', 'Calendar').slice(0, 2),
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.wait(Espo.loader.requirePromise('lib!@fullcalendar/moment'));
        this.wait(Espo.loader.requirePromise('lib!@fullcalendar/moment-timezone'));

        this.suppressLoadingAlert = this.options.suppressLoadingAlert;

		logger.debug(`setup(): this.suppressLoadingAlert → ${this.suppressLoadingAlert}`);
        this.date = this.options.date || null;
        this.mode = this.options.mode || this.defaultMode;
		logger.debug(`setup(): this.date → ${this.date}`);
        this.header = ('header' in this.options) ? this.options.header : this.header;

        this.scrollToNowSlots = this.options.scrollToNowSlots !== undefined ?
            this.options.scrollToNowSlots : this.scrollToNowSlots;
			logger.debug(`setup(): this.mode → ${this.mode}`);

        this.setupMode();

        this.$container = this.options.$container;

        this.colors = Espo.Utils
            .clone(this.getMetadata().get('clientDefs.Calendar.colors') || this.colors);

		logger.debug(`setup(): this.colors → ${this.colors}`);
        this.modeList = this.getMetadata()
            .get('clientDefs.Calendar.modeList') || this.modeList;

        this.scopeList = this.getConfig().get('calendarEntityList') || Espo.Utils.clone(this.scopeList);

        this.allDayScopeList = this.getMetadata().get('clientDefs.Calendar.allDayScopeList') ?? [];

        this.scopeList.forEach(scope => {
            if (this.getMetadata().get(`scopes.${scope}.calendarOneDay`) && !this.allDayScopeList.includes(scope)) {
                this.allDayScopeList.push(scope);
            }
        });

        this.onlyDateScopeList = this.scopeList.filter(scope => {
            return this.getMetadata().get(`entityDefs.${scope}.fields.dateStart.type`) === 'date';
        });

        this.slotDuration = this.options.slotDuration ||
            this.getPreferences().get('calendarSlotDuration') ||
            this.getMetadata().get('clientDefs.Calendar.slotDuration') ||
            this.slotDuration;

		logger.debug(`setup(): this.slotDuration → ${this.slotDuration}`);
        this.setupScrollHour();

        this.colors = {...this.colors, ...this.getHelper().themeManager.getParam('calendarColors')};

        this.isCustomViewAvailable = this.getAcl().getPermissionLevel('userCalendar') !== 'no';

        if (this.options.userId) {
            this.isCustomViewAvailable = false;
        }

		logger.debug(`setup(): this.isCustomViewAvailable → ${this.isCustomViewAvailable}`);
        const scopeList = [];
		logger.debug(`setup(): scopeList → ${scopeList}`);

        this.scopeList.forEach(scope => {
            if (this.getAcl().check(scope)) {
                scopeList.push(scope);
            }
        });

        this.scopeList = scopeList;

		logger.debug(`setup(): this.scopeList → ${this.scopeList}`);
        if (this.header) {
            this.enabledScopeList = this.getStoredEnabledScopeList() || Espo.Utils.clone(this.scopeList);
        } else {
            this.enabledScopeList = this.options.enabledScopeList || Espo.Utils.clone(this.scopeList);
        }

        if (Object.prototype.toString.call(this.enabledScopeList) !== '[object Array]') {
            this.enabledScopeList = [];
        }

		logger.debug(`setup(): this.enabledScopeList → ${this.enabledScopeList}`);
        this.enabledScopeList.forEach(item => {
            const color = this.getMetadata().get(['clientDefs', item, 'color']);
			logger.debug(`setup(): color → ${color}`);

            if (color) {
                this.colors[item] = color;
            }
        });

        if (this.header) {
			logger.debug('<<< Exiting setup()');
            this.createView('modeButtons', 'crm:views/calendar/mode-buttons', {
                selector: '.mode-buttons',
                isCustomViewAvailable: this.isCustomViewAvailable,
                modeList: this.modeList,
                scopeList: this.scopeList,
                mode: this.mode,
            });
        }
    }

    /**
     * @private
     */
    setupScrollHour() {
		logger.debug('>>> Entering setupScrollHour()');
        if (this.options.scrollHour !== undefined) {
            this.scrollHour = this.options.scrollHour;

			logger.debug(`setupScrollHour(): this.scrollHour → ${this.scrollHour}`);
            return;
        }

        const scrollHour = this.getPreferences().get('calendarScrollHour');
		logger.debug(`setupScrollHour(): scrollHour → ${scrollHour}`);

        if (scrollHour !== null) {
            this.scrollHour = scrollHour;

            return;
        }

        if (this.slotDuration < 30) {
            this.scrollHour = 8;
        }
		logger.debug('<<< Exiting setupScrollHour()');
    }

    setupMode() {
		logger.debug('>>> Entering setupMode()');
        this.viewMode = this.mode;

        this.isCustomView = false;
		logger.debug(`setupMode(): this.viewMode → ${this.viewMode}`);
        this.teamIdList = this.options.teamIdList || null;

		logger.debug(`setupMode(): this.isCustomView → ${this.isCustomView}`);
        if (this.teamIdList && !this.teamIdList.length) {
            this.teamIdList = null;
			logger.debug(`setupMode(): this.teamIdList → ${this.teamIdList}`);
        }

        if (~this.mode.indexOf('view-')) {
            this.viewId = this.mode.slice(5);
            this.isCustomView = true;

            const calendarViewDataList = this.getPreferences().get('calendarViewDataList') || [];
			logger.debug(`setupMode(): calendarViewDataList → ${calendarViewDataList}`);

            calendarViewDataList.forEach(item => {
                if (item.id === this.viewId) {
                    this.viewMode = item.mode;
                    this.teamIdList = item.teamIdList;
                    this.viewName = item.name;
                }
            });
        }
		logger.debug(`setupMode(): this.viewName → ${this.viewName}`);
    }

    /**
     * @private
     * @return {boolean}
     */
    isAgendaMode() {
		logger.debug('>>> Entering isAgendaMode()');
		logger.debug('<<< Exiting isAgendaMode()');
        return this.mode.indexOf('agenda') === 0;
    }

    /**
     * @param {string} mode
     */
    selectMode(mode) {
		logger.debug(`>>> Entering selectMode(mode=${mode})`);
        if (this.fullCalendarModeList.includes(mode) || mode.indexOf('view-') === 0) {
            const previousMode = this.mode;

            if (
                mode.indexOf('view-') === 0 ||
                mode.indexOf('view-') !== 0 && previousMode.indexOf('view-') === 0
            ) {
                this.trigger('change:mode', mode, true);

                return;
            }

            this.mode = mode;

			logger.debug(`selectMode(mode=${mode}): this.mode → ${this.mode}`);
            this.setupMode();

            if (this.isCustomView) {
                this.$el.find('button[data-action="editCustomView"]').removeClass('hidden');
            } else {
                this.$el.find('button[data-action="editCustomView"]').addClass('hidden');
            }

            this.$el.find('[data-action="mode"]').removeClass('active');
            this.$el.find('[data-mode="' + mode + '"]').addClass('active');

            this.calendar.changeView(this.modeViewMap[this.viewMode]);

            const toAgenda = previousMode.indexOf('agenda') !== 0 && mode.indexOf('agenda') === 0;
			logger.debug(`selectMode(mode=${mode}): toAgenda → ${toAgenda}`);
            const fromAgenda = previousMode.indexOf('agenda') === 0 && mode.indexOf('agenda') !== 0;

            if (
                toAgenda && !this.fetching ||
                fromAgenda && !this.fetching
            ) {
				logger.debug(`selectMode(mode=${mode}): fromAgenda → ${fromAgenda}`);
                this.calendar.refetchEvents();
            }

            this.updateDate();

            if (this.hasView('modeButtons')) {
                this.getModeButtonsView().mode = mode;
                this.getModeButtonsView().reRender();
				logger.debug(`selectMode(mode=${mode}): mode → ${mode}`);
            }
        }

        this.trigger('change:mode', mode);
		logger.debug(`<<< Exiting selectMode(mode=${mode})`);
    }

    /**
     * @return {import('./mode-buttons').default}
     */
    getModeButtonsView() {
		logger.debug('>>> Entering getModeButtonsView()');
		logger.debug('<<< Exiting getModeButtonsView()');
        return this.getView('modeButtons');
    }

    /**
     * @private
     * @param {string} name
     */
    toggleScopeFilter(name) {
		logger.debug(`>>> Entering toggleScopeFilter(name=${name})`);
        const index = this.enabledScopeList.indexOf(name);

        if (!~index) {
            this.enabledScopeList.push(name);
        } else {
            this.enabledScopeList.splice(index, 1);
        }

        this.storeEnabledScopeList(this.enabledScopeList);

        this.calendar.refetchEvents();
		logger.debug(`<<< Exiting toggleScopeFilter(name=${name})`);
    }

    /**
     * @private
     * @return {string[]|null}
     */
    getStoredEnabledScopeList() {
		logger.debug('>>> Entering getStoredEnabledScopeList()');
        const key = 'calendarEnabledScopeList';

		logger.warn(`getStoredEnabledScopeList(): key → ${key}`);
		logger.debug('<<< Exiting getStoredEnabledScopeList()');
        return this.getStorage().get('state', key) || null;
    }

    /**
     * @private
     * @param {string[]} enabledScopeList
     */
    storeEnabledScopeList(enabledScopeList) {
		logger.debug(`>>> Entering storeEnabledScopeList(enabledScopeList=${enabledScopeList})`);
        const key = 'calendarEnabledScopeList';

		logger.warn(`storeEnabledScopeList(enabledScopeList=${enabledScopeList}): key → ${key}`);
        this.getStorage().set('state', key, enabledScopeList);
		logger.debug(`<<< Exiting storeEnabledScopeList(enabledScopeList=${enabledScopeList})`);
    }

    /**
     * @private
     */
    updateDate() {
		logger.debug('>>> Entering updateDate()');
        if (!this.header) {
            return;
        }

        if (this.isToday()) {
            this.$el.find('button[data-action="today"]').addClass('active');
        } else {
            this.$el.find('button[data-action="today"]').removeClass('active');
        }

        const title = this.getTitle();
		logger.debug(`updateDate(): title → ${title}`);

        this.$el.find('.date-title h4 span').text(title);
		logger.debug('<<< Exiting updateDate()');
    }

    /**
     * @private
     * @return {boolean}
     */
    isToday() {
		logger.debug('>>> Entering isToday()');
        const view = this.calendar.view;

        const todayUnix = moment().unix();
		logger.debug(`isToday(): todayUnix → ${todayUnix}`);
        const startUnix = moment(view.activeStart).unix();
		logger.debug(`isToday(): startUnix → ${startUnix}`);
        const endUnix = moment(view.activeEnd).unix();
		logger.debug(`isToday(): endUnix → ${endUnix}`);

		logger.debug('<<< Exiting isToday()');
        return startUnix <= todayUnix && todayUnix < endUnix;
    }

    /**
     * @private
     * @return {string}
     */
    getTitle() {
		logger.debug('>>> Entering getTitle()');
        const view = this.calendar.view;

        const map = {
            timeGridWeek: 'week',
            timeGridDay: 'day',
            dayGridWeek: 'week',
            dayGridDay: 'day',
            dayGridMonth: 'month',
        };

        const viewName = map[view.type] || view.type;

        let title;

        const format = this.titleFormat[viewName];

        if (viewName === 'week') {
            const start = this.dateToMoment(view.currentStart).format(format);
            const end = this.dateToMoment(view.currentEnd).subtract(1, 'minute').format(format);
			logger.debug(`getTitle(): end → ${end}`);

            title = start !== end ?
                start + this.rangeSeparator + end :
                start;
        } else {
            title = this.dateToMoment(view.currentStart).format(format);
        }

        if (this.options.userId && this.options.userName) {
            title += ' (' + this.options.userName + ')';
        }

        title = this.getHelper().escapeString(title);

		logger.debug(`getTitle(): title → ${title}`);
		logger.debug('<<< Exiting getTitle()');
        return title;
    }

    /**
     * @typedef {{
     *     recordId,
     *     dateStart?: string,
     *     originalColor?: string,
     *     scope?: string,
     *     display: string,
     *     id: string,
     *     dateEnd?: string,
     *     dateStartDate?: ?string,
     *     title: string,
     *     dateEndDate?: ?string,
     *     status?: string,
     *     allDay?: boolean,
     *     start?: Date,
     *     end?: Date,
     * }} module:modules/crm/views/calendar/calendar~FcEvent
     */

    /**
     * @private
     * @param {Object.<string, *>} o
     * @return {module:modules/crm/views/calendar/calendar~FcEvent}
     */
    convertToFcEvent(o) {
		logger.debug(`>>> Entering convertToFcEvent(o=${o})`);
        const event = {
            title: o.name || '',
            scope: o.scope,
            id: o.scope + '-' + o.id,
            recordId: o.id,
            dateStart: o.dateStart,
            dateEnd: o.dateEnd,
            dateStartDate: o.dateStartDate,
            dateEndDate: o.dateEndDate,
            status: o.status,
            originalColor: o.color,
            display: 'block',
        };

        if (o.isWorkingRange) {
            event.display = 'inverse-background';
			logger.debug(`convertToFcEvent(o=${o}): event.display → ${event.display}`);
			logger.debug(`convertToFcEvent(o=${o}): event.color → ${event.color}`);
            event.groupId = 'nonWorking';
			logger.debug(`convertToFcEvent(o=${o}): event.groupId → ${event.groupId}`);
            event.color = this.colors['bg'];
        }

        if (this.teamIdList) {
            event.userIdList = o.userIdList || [];
			logger.debug(`convertToFcEvent(o=${o}): event.userIdList → ${event.userIdList}`);
            event.userNameMap = o.userNameMap || {};
			logger.debug(`convertToFcEvent(o=${o}): event.userNameMap → ${event.userNameMap}`);

            event.userIdList = event.userIdList.sort((v1, v2) => {
                return (event.userNameMap[v1] || '').localeCompare(event.userNameMap[v2] || '');
            });
        }

        this.eventAttributes.forEach(attr => {
            event[attr] = o[attr];
        });

        let start;
        let end;

        if (o.dateStart || o.dateStartDate) {
            start = !o.dateStartDate ?
                this.getDateTime().toMoment(o.dateStart) :
                this.dateToMoment(o.dateStartDate);
        }

        if (o.dateEnd || o.dateEndDate) {
            end = !o.dateEndDate ?
                this.getDateTime().toMoment(o.dateEnd) :
                this.dateToMoment(o.dateEndDate);
        }

        if (end && start) {
            event.duration = end.unix() - start.unix();
        }

        if (start) {
            event.start = start.toISOString(true);
        }

        if (end) {
            event.end = end.toISOString(true);
        }

        event.allDay = false;
		logger.debug(`convertToFcEvent(o=${o}): event.allDay → ${event.allDay}`);

        if (!o.isWorkingRange) {
            this.handleAllDay(event);
            this.fillColor(event);
            this.handleStatus(event);
        }

        if (o.isWorkingRange && !this.isAgendaMode()) {
            event.allDay = true;
        }

		logger.debug(`<<< Exiting convertToFcEvent(o=${o})`);
        return event;
    }

    /**
     * @private
     * @param {string|Date} date
     * @return {moment.Moment}
     */
    dateToMoment(date)  {
		logger.debug(`>>> Entering dateToMoment(date=${date})`);
		logger.debug(`<<< Exiting dateToMoment(date=${date})`);
        return moment.tz(
            date,
            this.getDateTime().getTimeZone()
        );
    }

    /**
     * @private
     * @param {string} scope
     * @return {string[]}
     */
    getEventTypeCompletedStatusList(scope) {
		logger.debug(`>>> Entering getEventTypeCompletedStatusList(scope=${scope})`);
		logger.debug(`<<< Exiting getEventTypeCompletedStatusList(scope=${scope})`);
        return this.getMetadata().get(['scopes', scope, 'completedStatusList']) || [];
    }

    /**
     * @private
     * @param {string} scope
     * @return {string[]}
     */
    getEventTypeCanceledStatusList(scope) {
		logger.debug(`>>> Entering getEventTypeCanceledStatusList(scope=${scope})`);
		logger.debug(`<<< Exiting getEventTypeCanceledStatusList(scope=${scope})`);
        return this.getMetadata().get(['scopes', scope, 'canceledStatusList']) || [];
    }

    /**
     * @private
     * @param {Record} event
     */
    fillColor(event) {
		logger.debug(`>>> Entering fillColor(event=${event})`);
        let color = this.colors[event.scope];

		logger.debug(`fillColor(event=${event}): color → ${color}`);
        if (event.originalColor) {
            color = event.originalColor;
        }

        if (!color) {
            color = this.getColorFromScopeName(event.scope);
        }

        if (
            color &&
            (
                this.getEventTypeCompletedStatusList(event.scope).includes(event.status) ||
                this.getEventTypeCanceledStatusList(event.scope).includes(event.status)
            )
        ) {
            color = this.shadeColor(color, 0.4);
        }

        event.color = color;
		logger.debug(`fillColor(event=${event}): event.color → ${event.color}`);
    }

    /**
     * @private
     * @param {Object} event
     */
    handleStatus(event) {
		logger.debug(`>>> Entering handleStatus(event=${event})`);
        if (this.getEventTypeCanceledStatusList(event.scope).includes(event.status)) {
            event.className = ['event-canceled'];
        } else {
            event.className = [];
			logger.debug(`<<< Exiting handleStatus(event=${event})`);
        }
    }

    /**
     * @private
     * @param {string} color
     * @param {number} percent
     * @return {string}
     */
    shadeColor(color, percent) {
		logger.debug(`>>> Entering shadeColor(color=${color},percent=${percent})`);
        if (color === 'transparent') {
            return color;
        }

        if (this.getThemeManager().getParam('isDark')) {
            percent *= -1;
        }

        const alpha = color.substring(7);
		logger.debug(`shadeColor(color=${color},percent=${percent}): alpha → ${alpha}`);

        const f = parseInt(color.slice(1, 7), 16),
            t = percent < 0 ? 0 : 255,
            p = percent < 0 ? percent * -1 : percent,
            R = f >> 16,
            G = f >> 8 & 0x00FF,
            B = f & 0x0000FF;
			logger.debug(`shadeColor(color=${color},percent=${percent}): f → ${f}`);

		logger.debug(`<<< Exiting shadeColor(color=${color},percent=${percent})`);
        return "#" + (
            0x1000000 + (
                Math.round((t - R) * p) + R) * 0x10000 +
            (Math.round((t - G) * p) + G) * 0x100 +
            (Math.round((t - B) * p) + B)
        ).toString(16).slice(1) + alpha;
    }

    /**
     * @private
     * @param {EventImpl} event
     * @param {boolean} [afterDrop]
     */
    handleAllDay(event, afterDrop) {
		logger.debug(`>>> Entering handleAllDay(event=${event},afterDrop=${afterDrop})`);
        let start = event.start ? this.dateToMoment(event.start) : null;
        const end = event.end ? this.dateToMoment(event.end) : null;
		logger.debug(`handleAllDay(event=${event},afterDrop=${afterDrop}): end → ${end}`);

        if (this.allDayScopeList.includes(event.scope)) {
            event.allDay = event.allDayCopy = true;
			logger.debug(`handleAllDay(event=${event},afterDrop=${afterDrop}): event.allDay → ${event.allDay}`);

            if (!afterDrop && end) {
                start = end.clone();

                if (
                    !event.dateEndDate &&
                    end.hours() === 0 &&
                    end.minutes() === 0
                ) {
                    start.add(-1, 'days');
                }
            }

            if (start.isSame(end)) {
                end.add(1, 'days');
            }

            if (start) {
                event.start = start.toDate();
            }

            if (end) {
                event.end = end.toDate();
            }

            return;
        }

        if (event.dateStartDate && event.dateEndDate) {
            event.allDay = true;
            event.allDayCopy = event.allDay;
			logger.debug(`handleAllDay(event=${event},afterDrop=${afterDrop}): event.allDayCopy → ${event.allDayCopy}`);

            if (!afterDrop && end) {
                end.add(1, 'days')
            }

            if (start) {
                event.start = start.toDate();
            }

            if (end) {
                event.end = end.toDate();
            }

            return;
        }

        if (!start || !end) {
            event.allDay = true;

            if (end) {
                start = end;
            }
        } else if (
            start.format('YYYY-DD') !== end.format('YYYY-DD') &&
            end.unix() - start.unix() >= 86400
        ) {
            event.allDay = true;

            //if (!notInitial) {
            if (end.hours() !== 0 || end.minutes() !== 0) {
                end.add(1, 'days');
            }
            //}
        } else {
            event.allDay = false;
        }

        event.allDayCopy = event.allDay;

        if (start) {
            event.start = start.toDate();
        }

        if (end) {
            event.end = end.toDate();
        }
		logger.debug(`<<< Exiting handleAllDay(event=${event},afterDrop=${afterDrop})`);
    }

    /**
     * @private
     * @param {Record[]} list
     * @return {Record[]}
     */
    convertToFcEvents(list) {
		logger.debug(`>>> Entering convertToFcEvents(list=${list})`);
        this.now = moment.tz(this.getDateTime().getTimeZone());

        const events = [];

        list.forEach(o => {
            const event = this.convertToFcEvent(o);
			logger.debug(`convertToFcEvents(list=${list}): event → ${event}`);

            events.push(event);
        });

		logger.debug(`<<< Exiting convertToFcEvents(list=${list})`);
        return events;
    }

    /**
     * @private
     * @param {string} date
     * @return {string}
     */
    convertDateTime(date) {
		logger.debug(`>>> Entering convertDateTime(date=${date})`);
        const format = this.getDateTime().internalDateTimeFormat;
        const timeZone = this.getDateTime().timeZone;
		logger.debug(`convertDateTime(date=${date}): format → ${format}`);
		logger.debug(`convertDateTime(date=${date}): timeZone → ${timeZone}`);

        const m = timeZone ?
            moment.tz(date, null, timeZone).utc() :
            moment.utc(date, null);

		logger.debug(`<<< Exiting convertDateTime(date=${date})`);
        return m.format(format) + ':00';
    }

    /**
     * @private
     * @return {number}
     */
    getCalculatedHeight() {
		logger.debug('>>> Entering getCalculatedHeight()');
        if (this.$container && this.$container.length) {
		logger.debug('<<< Exiting getCalculatedHeight()');
            return this.$container.height();
        }

        return this.getHelper().calculateContentContainerHeight(this.$el.find('.calendar'));
    }

    /**
     * @private
     */
    adjustSize() {
		logger.debug('>>> Entering adjustSize()');
        if (this.isRemoved()) {
            return;
        }

        const height = this.getCalculatedHeight();
		logger.debug(`adjustSize(): height → ${height}`);

        this.calendar.setOption('contentHeight', height);
        this.calendar.updateSize();
		logger.debug('<<< Exiting adjustSize()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.options.containerSelector) {
            this.$container = $(this.options.containerSelector);
        }

        this.$calendar = this.$el.find('div.calendar');

        const slotDuration = '00:' + this.slotDuration + ':00';
		logger.debug(`afterRender(): slotDuration → ${slotDuration}`);
        const timeFormat = this.getDateTime().timeFormat;
		logger.debug(`afterRender(): timeFormat → ${timeFormat}`);

        let slotLabelFormat = timeFormat;
		logger.debug(`afterRender(): slotLabelFormat → ${slotLabelFormat}`);

        if (~timeFormat.indexOf('a')) {
            slotLabelFormat = 'h:mma';
        } else if (~timeFormat.indexOf('A')) {
            slotLabelFormat = 'h:mmA';
        }

        /** @type {CalendarOptions & Object.<string, *>} */
        const options = {
            direction: this.getThemeManager().getDirection(),
            scrollTime: this.scrollHour + ':00',
            headerToolbar: false,
            slotLabelFormat: slotLabelFormat,
            eventTimeFormat: timeFormat,
            initialView: this.modeViewMap[this.viewMode],
            defaultRangeSeparator: this.rangeSeparator,
            weekNumbers: true,
            weekNumberCalculation: 'ISO',
            editable: true,
            selectable: true,
            selectMirror: true,
            height: this.options.height || void 0,
            firstDay: this.getDateTime().weekStart,
            slotEventOverlap: true,
            slotDuration: slotDuration,
            slotLabelInterval: '01:00',
            snapDuration: this.slotDuration * 60 * 1000,
            timeZone: this.getDateTime().timeZone || undefined,
            longPressDelay: 300,
            eventColor: this.colors[''],
            nowIndicator: true,
            allDayText: '',
            weekText: '',
            views: {
                week: {
                    dayHeaderFormat: 'ddd DD',
                },
                day: {
                    dayHeaderFormat: 'ddd DD',
                },
                month: {
                    dayHeaderFormat: 'ddd',
                },
            },
            windowResize: () => {
                this.adjustSize();
            },
            select: info => {
                const start = info.startStr;
                const end = info.endStr;
                const allDay = info.allDay;

                let dateEndDate = null;
                let dateStartDate = null;

                const dateStart = this.convertDateTime(start);
                const dateEnd = this.convertDateTime(end);

                if (allDay) {
                    dateStartDate = moment(start).format('YYYY-MM-DD');
                    dateEndDate = moment(end).clone().add(-1, 'days').format('YYYY-MM-DD');
                }

                this.createEvent({
                    dateStart: dateStart,
                    dateEnd: dateEnd,
                    allDay: allDay,
                    dateStartDate: dateStartDate,
                    dateEndDate: dateEndDate,
                })

                this.calendar.unselect();
            },
            eventClick: async info => {
                const event = info.event;

                /** @type {string} */
                const scope = event.extendedProps.scope;
                /** @type {string} */
                const recordId = event.extendedProps.recordId;

                const helper = new RecordModal();

                /** @type {import('views/modals/detail').default} */
                let modalView;

                modalView = await helper.showDetail(this, {
                    entityType: scope,
                    id: recordId,
                    removeDisabled: false,
                    beforeSave: () => {
						logger.debug(`afterRender(): helper → ${helper}`);
                        if (this.options.onSave) {
                            this.options.onSave();
                        }
                    },
                    beforeDestroy: () => {
                        if (this.options.onSave) {
                            this.options.onSave();
                        }
                    },
                    afterSave: (model, o) => {
                        if (!o.bypassClose) {
                            modalView.close();
                        }

                        this.updateModel(model);
                    },
                    afterDestroy: model => {
                        this.removeModel(model);
                    },
                });
            },
            datesSet: () => {
                this.date = this.dateToMoment(this.calendar.getDate()).format('YYYY-MM-DD');

                this.trigger('view', this.date, this.mode);
            },
            events: (info, callback) => {
                const dateTimeFormat = this.getDateTime().internalDateTimeFormat;
				logger.debug(`afterRender(): dateTimeFormat → ${dateTimeFormat}`);

                const from = moment.tz(info.startStr, info.timeZone);
				logger.debug(`afterRender(): from → ${from}`);
                const to = moment.tz(info.endStr, info.timeZone);
				logger.debug(`afterRender(): to → ${to}`);

                const fromStr = from.utc().format(dateTimeFormat);
				logger.debug(`afterRender(): fromStr → ${fromStr}`);
                const toStr = to.utc().format(dateTimeFormat);
				logger.debug(`afterRender(): toStr → ${toStr}`);

                this.fetchEvents(fromStr, toStr, callback);
            },
            eventDrop: async info => {
                const event = /** @type {EventImpl} */info.event;
                const delta = info.delta;

                const scope = event.extendedProps.scope;

                if (this.onlyDateScopeList.includes(scope)) {
                    info.revert();

                    return;
                }

                if (!event.allDay && event.extendedProps.allDayCopy) {
                    info.revert();

                    return;
                }

                if (event.allDay && !event.extendedProps.allDayCopy) {
                    info.revert();

                    return;
                }

                const start = event.start;
                const end = event.end;

                const dateStart = event.extendedProps.dateStart;
                const dateEnd = event.extendedProps.dateEnd;
                const dateStartDate = event.extendedProps.dateStartDate;
                const dateEndDate = event.extendedProps.dateEndDate;

                const attributes = {};

                if (dateStart) {
                    const dateString = this.getDateTime()
                        .toMoment(dateStart)
                        .add(delta)
                        .format(this.getDateTime().internalDateTimeFormat);

                    attributes.dateStart = this.convertDateTime(dateString);
                }

                if (dateEnd) {
                    const dateString = this.getDateTime()
                        .toMoment(dateEnd)
                        .add(delta)
                        .format(this.getDateTime().internalDateTimeFormat);

					logger.debug(`afterRender(): dateString → ${dateString}`);
                    attributes.dateEnd = this.convertDateTime(dateString);
                }

                if (dateStartDate) {
                    const m = this.dateToMoment(dateStartDate).add(delta);

                    attributes.dateStartDate = m.format(this.getDateTime().internalDateFormat);
                }

                if (dateEndDate) {
                    const m = this.dateToMoment(dateEndDate).add(delta);
					logger.debug(`afterRender(): m → ${m}`);

                    attributes.dateEndDate = m.format(this.getDateTime().internalDateFormat);
                }

                const props = this.obtainPropsFromEvent(event);

                if (!end && !this.allDayScopeList.includes(scope)) {
					logger.debug(`afterRender(): props → ${props}`);
                    props.end = moment.tz(start.toISOString(), null, this.getDateTime().timeZone)
                        .clone()
                        .add(event.extendedProps.duration, 's')
                        .toDate();
                }

                props.allDay = false;

                props.dateStart = attributes.dateStart;
                props.dateEnd = attributes.dateEnd;
                props.dateStartDate = attributes.dateStartDate;
                props.dateEndDate = attributes.dateEndDate;

                this.handleAllDay(props, true);
                this.fillColor(props);

                Espo.Ui.notify(this.translate('saving', 'messages'));

                const model = await this.getModelFactory().create(scope);
                model.id = props.recordId;

                if (this.options.onSave) {
					logger.debug(`afterRender(): props.dateEndDate → ${props.dateEndDate}`);
					logger.debug(`afterRender(): props.dateEnd → ${props.dateEnd}`);
                    this.options.onSave();
                }

                try {
                    await model.save(attributes, {patch: true});
                } catch (e) {
					logger.error('Exception in afterRender():', e.message, e);
                    info.revert();

                    return;
                }

                Espo.Ui.notify();

                this.applyPropsToEvent(event, props);
            },
            eventResize: async info => {
                const event = info.event;

                const attributes = {
                    dateEnd: this.convertDateTime(event.endStr),
                };

                const duration = moment(event.end).unix() - moment(event.start).unix();

                Espo.Ui.notify(this.translate('saving', 'messages'));

                const model = await this.getModelFactory().create(event.extendedProps.scope);
                model.id = event.extendedProps.recordId;

                if (this.options.onSave) {
					logger.debug(`afterRender(): duration → ${duration}`);
					logger.debug(`afterRender(): model → ${model}`);
                    this.options.onSave();
                }

                try {
                    await model.save(attributes, {patch: true})
                } catch (e) {
                    info.revert();

                    return;
                }

                Espo.Ui.notify();

                event.setExtendedProp('dateEnd', attributes.dateEnd);
                event.setExtendedProp('duration', duration);
            },
            eventAllow: (info, event) => {
                if (event.allDay && !info.allDay) {
                    return false;
                }

                if (!event.allDay && info.allDay) {
                    return false;
                }

                return true;
            }
        };

        if (this.teamIdList) {
            options.eventContent = arg => {
                const event = /** @type {EventImpl} */arg.event;

                const $content = $('<div>');

                $content.append(
                    $('<div>')
                        .append(
                            $('<div>')
                                .addClass('fc-event-main-frame')
                                .append(
                                    arg.timeText ?
                                        $('<div>').addClass('fc-event-time').text(arg.timeText) :
                                        undefined
                                )
                                .append(
                                    $('<div>').addClass('fc-event-title').text(event.title)
                                )
                        )
                );

                const userIdList = event.extendedProps.userIdList || [];

                userIdList.forEach(userId => {
					logger.debug(`afterRender(): options.eventContent → ${options.eventContent}`);
                    const userName = event.extendedProps.userNameMap[userId] || '';
                    let avatarHtml = this.getHelper().getAvatarHtml(userId, 'small', 13);

                    if (avatarHtml) {
                        avatarHtml += ' ';
                    }

                    const $div = $('<div>')
                        .addClass('user')
                        .css({overflow: 'hidden'})
                        .append(avatarHtml)
                        .append(
                            $('<span>').text(userName)
                        );

                    $content.append($div);
                });

                return {html: $content.get(0).innerHTML};
            };
        }

        if (!this.options.height) {
            options.contentHeight = this.getCalculatedHeight();
        } else {
            options.aspectRatio = 1.62;
			logger.debug(`afterRender(): options.aspectRatio → ${options.aspectRatio}`);
        }

        if (this.date) {
            options.initialDate = this.date;
        } else {
            this.$el.find('button[data-action="today"]').addClass('active');
        }

        setTimeout(() => {
            this.calendar = new FullCalendar.Calendar(this.$calendar.get(0), options);

            this.calendar.render();

            this.handleScrollToNow();
            this.updateDate();

            if (this.$container && this.$container.length) {
                this.adjustSize();
            }
        }, 150);
		logger.debug('<<< Exiting afterRender()');
    }

    /**
     * @private
     */
    handleScrollToNow() {
		logger.debug('>>> Entering handleScrollToNow()');
        if (!(this.mode === 'agendaWeek' || this.mode === 'agendaDay')) {
            return;
        }

        if (!this.isToday()) {
            return;
        }

        const scrollHour = this.getDateTime().getNowMoment().hours() -
            Math.floor(this.slotDuration * this.scrollToNowSlots / 60);
			logger.debug(`handleScrollToNow(): scrollHour → ${scrollHour}`);

        if (scrollHour < 0) {
            return;
        }

        this.calendar.scrollToTime(scrollHour + ':00');
		logger.debug('<<< Exiting handleScrollToNow()');
    }

    /**
     * @param {{
     *   [allDay]: boolean,
     *   [dateStart]: string,
     *   [dateEnd]: string,
     *   [dateStartDate]: ?string,
     *   [dateEndDate]: ?string,
     * }} [values]
     */
    async createEvent(values) {
		logger.debug(`>>> Entering createEvent(values=${values})`);
        values = values || {};

        if (
            !values.dateStart &&
            this.date !== this.getDateTime().getToday() &&
            (this.mode === 'day' || this.mode === 'agendaDay')
        ) {
            values.allDay = true;
			logger.debug(`createEvent(values=${values}): values.allDay → ${values.allDay}`);
			logger.debug(`createEvent(values=${values}): values.dateEndDate → ${values.dateEndDate}`);
            values.dateStartDate = this.date;
			logger.debug(`createEvent(values=${values}): values.dateStartDate → ${values.dateStartDate}`);
            values.dateEndDate = this.date;
        }

        const attributes = {};

        if (this.options.userId) {
            attributes.assignedUserId = this.options.userId;
			logger.debug(`createEvent(values=${values}): attributes.assignedUserId → ${attributes.assignedUserId}`);
            attributes.assignedUserName = this.options.userName || this.options.userId;
			logger.debug(`createEvent(values=${values}): attributes.assignedUserName → ${attributes.assignedUserName}`);
        }

        const scopeList = this.enabledScopeList.filter(it => !this.onlyDateScopeList.includes(it));
		logger.debug(`createEvent(values=${values}): scopeList → ${scopeList}`);

        Espo.Ui.notifyWait();

        const view = await this.createView('dialog', 'crm:views/calendar/modals/edit', {
            attributes: attributes,
            enabledScopeList: scopeList,
            scopeList: this.scopeList,
            allDay: values.allDay,
            dateStartDate: values.dateStartDate,
            dateEndDate: values.dateEndDate,
            dateStart: values.dateStart,
            dateEnd: values.dateEnd,
        });

        let added = false;

        this.listenTo(view, 'before:save', () => {
            if (this.options.onSave) {
                this.options.onSave();
            }
        });

        this.listenTo(view, 'after:save', model => {
            if (!added) {
                this.addModel(model);
                added = true;

                return;
            }

            this.updateModel(model);
        });

        await view.render();

        Espo.Ui.notify();
		logger.debug(`<<< Exiting createEvent(values=${values})`);
    }

    /**
     * @private
     * @param {string} from
     * @param {string} to
     * @param {function} callback
     */
    fetchEvents(from, to, callback) {
		logger.debug(`>>> Entering fetchEvents(from=${from},to=${to},callback=${callback})`);
        let url = `Activities?from=${from}&to=${to}`;

        if (this.options.userId) {
            url += '&userId=' + this.options.userId;
        }

        url += '&scopeList=' + encodeURIComponent(this.enabledScopeList.join(','));

        if (this.teamIdList && this.teamIdList.length) {
            url += '&teamIdList=' + encodeURIComponent(this.teamIdList.join(','));
        }

        const agenda = this.mode === 'agendaWeek' || this.mode === 'agendaDay';
		logger.debug(`fetchEvents(from=${from},to=${to},callback=${callback}): agenda → ${agenda}`);

        url += '&agenda=' + encodeURIComponent(agenda);

        if (!this.suppressLoadingAlert) {
            Espo.Ui.notifyWait();
        }

        Espo.Ajax.getRequest(url).then(data => {
            const events = this.convertToFcEvents(data);
			logger.debug(`fetchEvents(from=${from},to=${to},callback=${callback}): events → ${events}`);

            callback(events);

            Espo.Ui.notify(false);
        });

        this.fetching = true;
        this.suppressLoadingAlert = false;
		logger.debug(`fetchEvents(from=${from},to=${to},callback=${callback}): this.fetching → ${this.fetching}`);

        setTimeout(() => this.fetching = false, 50)
		logger.debug(`fetchEvents(from=${from},to=${to},callback=${callback}): this.suppressLoadingAlert → ${this.suppressLoadingAlert}`);
    }

    /**
     * @private
     * @param {import('model').default} model
     */
    addModel(model) {
		logger.debug(`>>> Entering addModel(model=${model})`);
        const attributes = model.getClonedAttributes();

		logger.debug(`addModel(model=${model}): attributes → ${attributes}`);
        attributes.scope = model.entityType;
		logger.debug(`addModel(model=${model}): attributes.scope → ${attributes.scope}`);

        const event = this.convertToFcEvent(attributes);
		logger.debug(`addModel(model=${model}): event → ${event}`);

        // true passed to prevent duplicates after re-fetch.
        this.calendar.addEvent(event, true);
		logger.debug(`<<< Exiting addModel(model=${model})`);
    }

    /**
     * @private
     * @param {import('model').default} model
     */
    updateModel(model) {
		logger.debug(`>>> Entering updateModel(model=${model})`);
        const eventId = model.entityType + '-' + model.id;

		logger.debug(`updateModel(model=${model}): eventId → ${eventId}`);
        const event = this.calendar.getEventById(eventId);
		logger.debug(`updateModel(model=${model}): event → ${event}`);

        if (!event) {
            return;
        }

        const attributes = model.getClonedAttributes();
		logger.debug(`updateModel(model=${model}): attributes → ${attributes}`);

        attributes.scope = model.entityType;
		logger.debug(`updateModel(model=${model}): attributes.scope → ${attributes.scope}`);

        const data = this.convertToFcEvent(attributes);

        this.applyPropsToEvent(event, data);
		logger.debug(`<<< Exiting updateModel(model=${model})`);
    }

    /**
     * @private
     * @param {EventImpl} event
     * @return {module:modules/crm/views/calendar/calendar~FcEvent}
     */
    obtainPropsFromEvent(event) {
		logger.debug(`>>> Entering obtainPropsFromEvent(event=${event})`);
        const props = {};

        for (const key in event.extendedProps) {
            props[key] = event.extendedProps[key];
        }

        props.allDay = event.allDay;
		logger.debug(`obtainPropsFromEvent(event=${event}): props.allDay → ${props.allDay}`);
		logger.debug(`obtainPropsFromEvent(event=${event}): props.end → ${props.end}`);
		logger.debug(`obtainPropsFromEvent(event=${event}): props.title → ${props.title}`);
		logger.debug(`obtainPropsFromEvent(event=${event}): props.id → ${props.id}`);
		logger.debug(`obtainPropsFromEvent(event=${event}): props.color → ${props.color}`);
        props.start = event.start;
		logger.debug(`obtainPropsFromEvent(event=${event}): props.start → ${props.start}`);
        props.end = event.end;
        props.title = event.title;
        props.id = event.id;
        props.color = event.color;

		logger.debug(`<<< Exiting obtainPropsFromEvent(event=${event})`);
        return props;
    }

    /**
     * @private
     * @param {EventImpl} event
     * @param {{start?: Date, end?: Date, allDay: boolean} & Record} props
     */
    applyPropsToEvent(event, props) {
		logger.debug(`>>> Entering applyPropsToEvent(event=${event},props=${props})`);
        if ('start' in props) {
            if (
                !props.allDay &&
                props.end &&
                props.end.getTime() === props.start.getTime()
            ) {
                // Otherwise, 0-duration event would disappear.
                props.end = moment(props.end).add(1, 'hour').toDate();
            }

            event.setDates(props.start, props.end, {allDay: props.allDay});
        }

        for (const key in props) {
            const value = props[key];

            if (
                key === 'start' ||
                key === 'end' ||
                key === 'allDay'
            ) {
                continue;
            }

            if (key === 'className') {
                event.setProp('classNames', value);

                continue;
            }

            if (this.extendedProps.includes(key)) {
                event.setExtendedProp(key, value);

                continue;
            }

            event.setProp(key, value);
			logger.debug(`<<< Exiting applyPropsToEvent(event=${event},props=${props})`);
        }
    }

    /**
     * @private
     * @param {import('model').default} model
     */
    removeModel(model) {
		logger.debug(`>>> Entering removeModel(model=${model})`);
        const event = this.calendar.getEventById(model.entityType + '-' + model.id);

		logger.debug(`removeModel(model=${model}): event → ${event}`);
        if (!event) {
            return;
        }

        event.remove();
		logger.debug(`<<< Exiting removeModel(model=${model})`);
    }

    /**
     * @param {{suppressLoadingAlert: boolean}} [options]
     */
    actionRefresh(options) {
		logger.debug(`>>> Entering actionRefresh(options=${options})`);
        if (options && options.suppressLoadingAlert) {
            this.suppressLoadingAlert = true;
        }

		logger.debug(`actionRefresh(options=${options}): this.suppressLoadingAlert → ${this.suppressLoadingAlert}`);
        this.calendar.refetchEvents();
		logger.debug(`<<< Exiting actionRefresh(options=${options})`);
    }

    actionPrevious() {
		logger.debug('>>> Entering actionPrevious()');
        this.calendar.prev();

        this.handleScrollToNow();
        this.updateDate();
		logger.debug('<<< Exiting actionPrevious()');
    }

    actionNext() {
		logger.debug('>>> Entering actionNext()');
        this.calendar.next();

        this.handleScrollToNow();
        this.updateDate();
		logger.debug('<<< Exiting actionNext()');
    }

    /**
     * @private
     * @param {string} scope
     * @return {string|undefined}
     */
    getColorFromScopeName(scope) {
		logger.debug(`>>> Entering getColorFromScopeName(scope=${scope})`);
        const additionalColorList = this.getMetadata().get('clientDefs.Calendar.additionalColorList') || [];

		logger.debug(`getColorFromScopeName(scope=${scope}): additionalColorList → ${additionalColorList}`);
        if (!additionalColorList.length) {
            return;
        }

        const colors = this.getMetadata().get('clientDefs.Calendar.colors') || {};
		logger.debug(`getColorFromScopeName(scope=${scope}): colors → ${colors}`);

        const scopeList = this.getConfig().get('calendarEntityList') || [];
		logger.debug(`getColorFromScopeName(scope=${scope}): scopeList → ${scopeList}`);

        let index = 0;
        let j = 0;

        for (let i = 0; i < scopeList.length; i++) {
            if (scopeList[i] in colors) {
                continue;
            }

            if (scopeList[i] === scope) {
                index = j;

                break;
            }

            j++;
        }

        index = index % additionalColorList.length;
        this.colors[scope] = additionalColorList[index];

		logger.debug(`<<< Exiting getColorFromScopeName(scope=${scope})`);
        return this.colors[scope];
    }

    actionToday() {
		logger.debug('>>> Entering actionToday()');
        if (this.isToday()) {
            this.actionRefresh();

            return;
        }

        this.calendar.today();

        this.handleScrollToNow();
        this.updateDate();
		logger.debug('<<< Exiting actionToday()');
    }
}

export default CalendarView;
