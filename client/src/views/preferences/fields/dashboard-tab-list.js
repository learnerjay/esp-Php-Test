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

import ArrayFieldView from 'views/fields/array';
const logger = console;

// noinspection JSUnusedGlobalSymbols
export default class extends ArrayFieldView {

    maxItemLength = 36

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.translatedOptions = {};

		logger.debug(`setup(): this.translatedOptions → ${this.translatedOptions}`);
        const list = this.model.get(this.name) || [];
		logger.debug(`setup(): list → ${list}`);

        list.forEach(value => {
            this.translatedOptions[value] = value;
        });

        this.validations.push('uniqueLabel');
		logger.info('<<< Exiting setup()');
    }

    getItemHtml(value) {
		logger.info(`>>> Entering getItemHtml(value=${value})`);
        value = value.toString();

		logger.debug(`getItemHtml(value=${value}): value → ${value}`);
        const translatedValue = this.translatedOptions[value] || value;

		logger.info(`<<< Exiting getItemHtml(value=${value})`);
        return $('<div>')
            .addClass('list-group-item link-with-role form-inline')
            .attr('data-value', value)
            .append(
                (() => {
                    const span = document.createElement('span');
                    span.className = 'drag-handle pull-left';
                    span.append(
                        (() => {
                            const span = document.createElement('span');
                            span.className = 'fas fa-grip fa-sm';

                            return span;
                        })(),
                    );

                    return span;
                })(),
            )
            .append(
                $('<div>')
                    .addClass('pull-left')
                    .css('width', 'calc(100% - var(--36px))')
                    .css('display', 'inline-block')
                    .append(
                        $('<input>')
                            .attr('maxLength', this.maxItemLength)
                            .attr('data-name', 'translatedValue')
                            .attr('data-value', value)
                            .addClass('role form-control input-sm')
                            .attr('value', translatedValue)
                            .css('width', 'calc(100% - var(--4px))')
                    )
            )
            .append(
                $('<div>')
                    .css('width', 'var(--18px)')
                    .css('display', 'inline-block')
                    .css('vertical-align', 'top')
                    .append(
                        $('<a>')
                            .attr('role', 'button')
                            .attr('tabindex', '0')
                            .addClass('pull-right')
                            .attr('data-value', value)
                            .attr('data-action', 'removeValue')
                            .append(
                                $('<span>').addClass('fas fa-times')
                            )
                    )
            )
            .get(0).outerHTML;
    }

    /**
     * @private
     * @return {boolean}
     */
    validateUniqueLabel() {
		logger.info('>>> Entering validateUniqueLabel()');
        const keyList = this.model.get(this.name) || [];
        const labels = this.model.get('translatedOptions') || {};
		logger.debug(`validateUniqueLabel(): keyList → ${keyList}`);
		logger.debug(`validateUniqueLabel(): labels → ${labels}`);
        const metLabelList = [];

        for (const key of keyList) {
            const label = labels[key];

            if (!label) {
                return true;
            }

            if (metLabelList.indexOf(label) !== -1) {
                return true;
            }

            metLabelList.push(label);
        }

		logger.info('<<< Exiting validateUniqueLabel()');
        return false;
    }

    fetch() {
		logger.info('>>> Entering fetch()');
        const data = super.fetch();

		const _startApi_fetch_135 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _startApi_fetch_135} ms`);
		logger.debug(`fetch(): data → ${data}`);
        data.translatedOptions = {};
		logger.debug(`fetch(): data.translatedOptions → ${data.translatedOptions}`);

        (data[this.name] || []).forEach(value => {
            const valueInternal = CSS.escape(value);
			logger.debug(`fetch(): valueInternal → ${valueInternal}`);

            data.translatedOptions[value] = this.$el
                .find(`input[data-name="translatedValue"][data-value="${valueInternal}"]`)
                .val() || value;
        });

		logger.info('<<< Exiting fetch()');
        return data;
    }
}
