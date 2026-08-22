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
import moment from 'moment';
import Timepicker from 'ui/timepicker';
const logger = console;

export default class TimeRangeItemEdit extends View  {

    // language=Handlebars
    templateContent = `
        <div class="row">
            <div class="start-container col-xs-5">
                <input
                    class="form-control numeric-text"
                    type="text"
                    data-name="start"
                    value="{{start}}"
                    autocomplete="espo-start"
                    spellcheck="false"
                >
            </div>
            <div class="start-container col-xs-1 center-align">
                <span class="field-row-text-item">&nbsp;–&nbsp;</span>
            </div>
            <div class="end-container col-xs-5">
                <input
                    class="form-control numeric-text"
                    type="text"
                    data-name="end"
                    value="{{end}}"
                    autocomplete="espo-end"
                    spellcheck="false"
                >
            </div>
            <div class="col-xs-1 center-align">
                <a
                    role="button"
                    tabindex="0"
                    class="remove-item field-row-text-item"
                    data-key="{{key}}"
                    title="{{translate 'Remove'}}"
                ><span class="fas fa-times"></span></a>
            </div>
        </div>
    `

    timeFormatMap = {
        'HH:mm': 'H:i',
        'hh:mm A': 'h:i A',
        'hh:mm a': 'h:i a',
        'hh:mmA': 'h:iA',
        'hh:mma': 'h:ia',
    }

    minuteStep = 30

    /**
     * @private
     * @type {HTMLInputElement}
     */
    startElement

    /**
     * @private
     * @type {HTMLInputElement}
     */
    endElement

    /**
     * @private
     * @type {import('ui/timepicker').default}
     */
    startTimepicker

    /**
     * @private
     * @type {import('ui/timepicker').default}
     */
    endTimepicker

    data () {
		logger.debug('>>> Entering data()');
        const data = {};

        data.start = this.convertTimeToDisplay(this.value[0]);
        data.end = this.convertTimeToDisplay(this.value[1]);

        data.key = this.key;
		logger.debug(`data(): data.key → ${data.key}`);

		logger.debug('<<< Exiting data()');
        return data;
    }

    setup () {
		logger.debug('>>> Entering setup()');
        this.value = this.options.value || [null, null];
        this.key = this.options.key;

        this.on('remove', () => this.destroyTimepickers());
		logger.debug(`setup(): this.value → ${this.value}`);
    }

    convertTimeToDisplay(value) {
		logger.debug(`>>> Entering convertTimeToDisplay(value=${value})`);
        if (!value) {
            return '';
        }

        const m = moment(value, 'HH:mm');
		logger.debug(`convertTimeToDisplay(value=${value}): m → ${m}`);

        if (!m.isValid()) {
		logger.debug(`<<< Exiting convertTimeToDisplay(value=${value})`);
            return '';
        }

        return m.format(this.getDateTime().timeFormat);
    }

    /**
     * @param {string} value
     * @return {string|null}
     */
    convertTimeFromDisplay(value) {
		logger.debug(`>>> Entering convertTimeFromDisplay(value=${value})`);
        if (!value) {
            return null;
        }

        const m = moment(value, this.getDateTime().timeFormat);
		logger.debug(`convertTimeFromDisplay(value=${value}): m → ${m}`);

        if (!m.isValid()) {
		logger.debug(`<<< Exiting convertTimeFromDisplay(value=${value})`);
            return null;
        }

        return m.format('HH:mm');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.startElement = this.element.querySelector('[data-name="start"]');
        this.endElement = this.element.querySelector('[data-name="end"]');

        if (this.startElement) {
            this.startTimepicker = this.initTimepicker(this.startElement);
            this.endTimepicker = this.initTimepicker(this.endElement);

            this.setMinTime();

            this.startTimepicker.addChangeEventListener(() => this.setMinTime());
			logger.debug('<<< Exiting afterRender()');
        }
    }

    setMinTime() {
		logger.debug('>>> Entering setMinTime()');
        const value = this.startElement.value;

        const parsedValue = this.convertTimeFromDisplay(value);
		logger.debug(`setMinTime(): parsedValue → ${parsedValue}`);

        if (parsedValue !== '00:00') {
            this.endTimepicker.setMaxTime(this.convertTimeToDisplay('24:00'));
        } else {
            this.endTimepicker.setMaxTime(null);
        }

        if (!value) {
            this.endTimepicker.setMinTime(null);

            return;
        }

        const minValue = moment(parsedValue, 'HH:mm')
            .add(this.minuteStep, 'minute')
            .format(this.getDateTime().timeFormat);

		logger.debug(`setMinTime(): minValue → ${minValue}`);
        this.endTimepicker.setMinTime(minValue);
		logger.debug('<<< Exiting setMinTime()');
    }

    /**
     * @private
     * @param {HTMLInputElement} element
     * @return {Timepicker}
     */
    initTimepicker(element) {
		logger.debug(`>>> Entering initTimepicker(element=${element})`);
        const timepicker = new Timepicker(element, {
            step: this.minuteStep,
            timeFormat: this.timeFormatMap[this.getDateTime().timeFormat],
        })

		logger.debug(`initTimepicker(element=${element}): timepicker → ${timepicker}`);
        timepicker.addChangeEventListener(() => this.trigger('change'));

        element.setAttribute('autocomplete', 'espo-time-range-item');

		logger.debug(`<<< Exiting initTimepicker(element=${element})`);
        return timepicker;
    }

    destroyTimepickers() {
		logger.debug('>>> Entering destroyTimepickers()');
        if (this.startTimepicker) {
            this.startTimepicker.destroy();
        }

        if (this.endTimepicker) {
            this.endTimepicker.destroy();
			logger.debug('<<< Exiting destroyTimepickers()');
        }
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
		logger.debug('<<< Exiting fetch()');
        return [
            this.convertTimeFromDisplay(this.startElement.value),
            this.convertTimeFromDisplay(this.endElement.value),
        ];
    }
}
