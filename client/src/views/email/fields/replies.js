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

import LinkMultipleFieldView from 'views/fields/link-multiple';
const logger = console;

export default class extends LinkMultipleFieldView {

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
        const attributeList = super.getAttributeList();

		logger.debug(`getAttributeList(): attributeList → ${attributeList}`);
        attributeList.push(this.name + 'Columns');

		logger.debug('<<< Exiting getAttributeList()');
        return attributeList;
    }

    getDetailLinkHtml(id) {
		logger.debug(`>>> Entering getDetailLinkHtml(id=${id})`);
        const html = super.getDetailLinkHtml(id);

		logger.debug(`getDetailLinkHtml(id=${id}): html → ${html}`);
        const columns = this.model.get(this.name + 'Columns') || {};
		logger.debug(`getDetailLinkHtml(id=${id}): columns → ${columns}`);

        const status = (columns[id] || {})['status'];
		logger.debug(`getDetailLinkHtml(id=${id}): status → ${status}`);

		logger.debug(`<<< Exiting getDetailLinkHtml(id=${id})`);
        return $('<div>')
            .append(
                $('<span>')
                    .addClass('fas fa-arrow-right fa-sm link-multiple-item-icon')
                    .addClass(status === 'Draft' ? 'text-warning' : 'text-success')
            )
            .append(html)
            .html();
    }
}
