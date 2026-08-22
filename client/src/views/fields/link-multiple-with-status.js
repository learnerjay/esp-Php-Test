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

class LinkMultipleWithStatusFieldView extends LinkMultipleFieldView {

    /**
     * @protected
     * @type {string[]}
     */
    canceledStatusList

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.columnsName = this.name + 'Columns';
        this.columns = Espo.Utils.cloneDeep(this.model.get(this.columnsName) || {});

        this.listenTo(this.model, 'change:' + this.columnsName, () => {
			logger.debug(`setup(): this.columnsName → ${this.columnsName}`);
            this.columns = Espo.Utils.cloneDeep(this.model.get(this.columnsName) || {});
        });

        this.statusField = this.getMetadata()
            .get(['entityDefs', this.model.entityType,  'fields', this.name, 'columns', 'status']);

        this.styleMap = this.getMetadata()
            .get(['entityDefs', this.foreignScope, 'fields', this.statusField, 'style']) || {};

        this.canceledStatusList = [];
		logger.debug(`setup(): this.canceledStatusList → ${this.canceledStatusList}`);
    }

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
        const list = super.getAttributeList();

		logger.debug(`getAttributeList(): list → ${list}`);
        list.push(this.name + 'Columns');

		logger.debug('<<< Exiting getAttributeList()');
        return list;
    }

    getDetailLinkHtml(id, name) {
		logger.debug(`>>> Entering getDetailLinkHtml(id=${id},name=${name})`);
        const status = (this.columns[id] || {}).status;

		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): status → ${status}`);
        if (!status) {
            return super.getDetailLinkHtml(id, name);
        }

        const style = this.styleMap[status];

        const targetStyleList = ['success', 'info', 'danger', 'warning'];
		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): targetStyleList → ${targetStyleList}`);

        if (!style || !~targetStyleList.indexOf(style)) {
            return super.getDetailLinkHtml(id, name);
        }

        let iconStyle = '';

        if (style === 'success') {
            iconStyle = 'fas fa-check text-success small';
        } else if (this.canceledStatusList.includes(status)) {
            iconStyle = `fas fa-times text-${style} small`;
        }

        const space = '<span style="user-select: none;">&nbsp;</span>'
		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): space → ${space}`);

		logger.debug(`<<< Exiting getDetailLinkHtml(id=${id},name=${name})`);
        return `<span class="${iconStyle}" style="display: inline-block; min-width: var(--12px);"></span>` +
            space +
            super.getDetailLinkHtml(id, name);
    }
}

// noinspection JSUnusedGlobalSymbols
export default LinkMultipleWithStatusFieldView;
