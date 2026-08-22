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

import BaseDashletView from 'views/dashlets/abstract/base';
const logger = console;

class CalendarDashletView extends BaseDashletView {

    name = 'Calendar'
    noPadding = true

    templateContent =`<div class="calendar-container">{{{calendar}}}</div>`

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        const mode = this.getOption('mode');

		logger.debug(`afterRender(): mode → ${mode}`);
        if (mode === 'timeline') {
            const userList = [];
            const userIdList = this.getOption('usersIds') || [];
			logger.debug(`afterRender(): userIdList → ${userIdList}`);
            const userNames = this.getOption('usersNames') || {};
			logger.debug(`afterRender(): userNames → ${userNames}`);

            userIdList.forEach(id => {
                userList.push({
                    id: id,
                    name: userNames[id] || id,
                });
            });

            const viewName = this.getMetadata().get(['clientDefs', 'Calendar', 'timelineView']) ||
                'crm:views/calendar/timeline';

            this.createView('calendar', viewName, {
                selector: '> .calendar-container',
                header: false,
                calendarType: 'shared',
                userList: userList,
                enabledScopeList: this.getOption('enabledScopeList'),
                suppressLoadingAlert: true,
            }, view => {
                view.render();
            });

            return;
        }

        let teamIdList = null;
		logger.debug(`afterRender(): teamIdList → ${teamIdList}`);

        if (['basicWeek', 'month', 'basicDay'].includes(mode)) {
            teamIdList = this.getOption('teamsIds');
        }

        const viewName = this.getMetadata().get(['clientDefs', 'Calendar', 'calendarView']) ||
            'crm:views/calendar/calendar';

        this.createView('calendar', viewName, {
            mode: mode,
            selector: '> .calendar-container',
            header: false,
            enabledScopeList: this.getOption('enabledScopeList'),
            containerSelector: this.getSelector(),
            teamIdList: teamIdList,
            scrollToNowSlots: 3,
            suppressLoadingAlert: true,
        }, view => {
            this.listenTo(view, 'view', () => {
				logger.debug(`afterRender(): viewName → ${viewName}`);
                if (this.getOption('mode') === 'month') {
                    const title = this.getOption('title');

                    const $container = $('<span>')
                        .append(
                            $('<span>').text(title),
                            ' <span class="chevron-right"></span> ',
                            $('<span>').text(view.getTitle())
                        );

                    const $headerSpan = this.$el.closest('.panel').find('.panel-heading > .panel-title > span');

                    $headerSpan.html($container.get(0).innerHTML);
                }
            });

            view.render();

            this.on('resize', () => {
                setTimeout(() => view.adjustSize(), 50);
            });
        });
		logger.debug('<<< Exiting afterRender()');
    }

    setupActionList() {
		logger.debug('>>> Entering setupActionList()');
        this.actionList.unshift({
            name: 'viewCalendar',
            text: this.translate('View Calendar', 'labels', 'Calendar'),
            url: '#Calendar',
            iconClass: 'far fa-calendar-alt',
            onClick: () => this.actionViewCalendar(),
        });
		logger.debug('<<< Exiting setupActionList()');
    }

    setupButtonList() {
		logger.debug('>>> Entering setupButtonList()');
        if (this.getOption('mode') !== 'timeline') {
            this.buttonList.push({
                name: 'previous',
                html: '<span class="fas fa-chevron-left"></span>',
                onClick: () => this.actionPrevious(),
            });

            this.buttonList.push({
                name: 'next',
                html: '<span class="fas fa-chevron-right"></span>',
                onClick: () => this.actionNext(),
            });
			logger.debug('<<< Exiting setupButtonList()');
        }
    }

    /**
     * @return {
     *     import('modules/crm/views/calendar/calendar').default |
     *     import('modules/crm/views/calendar/timeline').default
     * }
     */
    getCalendarView() {
		logger.debug('>>> Entering getCalendarView()');
		logger.debug('<<< Exiting getCalendarView()');
        return this.getView('calendar');
    }

    actionRefresh() {
		logger.debug('>>> Entering actionRefresh()');
        const view = this.getCalendarView();

		logger.debug(`actionRefresh(): view → ${view}`);
        if (!view) {
            return;
        }

        view.actionRefresh();
		logger.debug('<<< Exiting actionRefresh()');
    }

    autoRefresh() {
		logger.debug('>>> Entering autoRefresh()');
        const view = this.getCalendarView();

		logger.debug(`autoRefresh(): view → ${view}`);
        if (!view) {
            return;
        }

        view.actionRefresh({suppressLoadingAlert: true});
		logger.debug('<<< Exiting autoRefresh()');
    }

    actionNext() {
		logger.debug('>>> Entering actionNext()');
        const view = this.getCalendarView();

		logger.debug(`actionNext(): view → ${view}`);
        if (!view) {
            return;
        }

        view.actionNext();
		logger.debug('<<< Exiting actionNext()');
    }

    actionPrevious() {
		logger.debug('>>> Entering actionPrevious()');
        const view = this.getCalendarView();

		logger.debug(`actionPrevious(): view → ${view}`);
        if (!view) {
            return;
        }

        view.actionPrevious();
		logger.debug('<<< Exiting actionPrevious()');
    }

    actionViewCalendar() {
		logger.debug('>>> Entering actionViewCalendar()');
        this.getRouter().navigate('#Calendar', {trigger: true});
		logger.debug('<<< Exiting actionViewCalendar()');
    }
}

export default CalendarDashletView;
