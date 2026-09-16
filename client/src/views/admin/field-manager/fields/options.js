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

export default class FieldManagerOptionsFieldView extends ArrayFieldView {

    maxItemLength = 100

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.translatedOptions = {};

		logger.debug(`setup(): this.translatedOptions → ${this.translatedOptions}`);
        const list = this.model.get(this.name) || [];
		logger.debug(`setup(): list → ${list}`);

        list.forEach(value => {
            this.translatedOptions[value] = this.getLanguage()
                .translateOption(value, this.options.field, this.options.scope);
        });

        this.model.fetchedAttributes.translatedOptions = this.translatedOptions;
		logger.info('<<< Exiting setup()');
    }

    getItemHtml(value) {
		logger.info(`>>> Entering getItemHtml(value=${value})`);
        // Do not use the `html` method to avoid XSS.

        const text = (this.translatedOptions[value] || value);
		logger.debug(`getItemHtml(value=${value}): text → ${text}`);

        const $div = $('<div>')
            .addClass('list-group-item link-with-role form-inline')
            .attr('data-value', value)
            .append(
                $('<div>')
                    .addClass('pull-left item-content')
                    .css('width', '92%')
                    .css('display', 'inline-block')
                    .append(
                        $('<input>')
                            .attr('type', 'text')
                            .attr('data-name', 'translatedValue')
                            .attr('data-value', value)
                            .addClass('role form-control input-sm pull-right')
                            .attr('value', text)
                            .css('width', 'auto')
                    )
                    .append(
                        $('<div>')
                            .addClass('item-text')
                            .text(value)
                    )
            )
            .append(
                $('<div>')
                    .css('width', '8%')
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
            .append(
                $('<br>').css('clear', 'both')
            );

		logger.info(`<<< Exiting getItemHtml(value=${value})`);
        return $div.get(0).outerHTML;
    }

    fetch() {
		logger.info('>>> Entering fetch()');
        const data = super.fetch();

		const _startApi_fetch_102 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _startApi_fetch_102} ms`);
		logger.debug(`fetch(): data → ${data}`);
		logger.debug(`fetch(): data.translatedOptions → ${data.translatedOptions}`);
        if (!data[this.name].length) {
            data[this.name] = null;
            data.translatedOptions = {};

            return data;
        }

        data.translatedOptions = {};

        (data[this.name] || []).forEach(value => {
            const valueInternal = CSS.escape(value);
			logger.debug(`fetch(): valueInternal → ${valueInternal}`);

            const translatedValue = this.$el
                .find(`input[data-name="translatedValue"][data-value="${valueInternal}"]`).val() || value;

            data.translatedOptions[value] = translatedValue.toString();
        });

		logger.info('<<< Exiting fetch()');
        return data;
    }
}
