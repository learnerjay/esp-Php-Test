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

import LayoutIndexView from 'views/admin/layouts/index';
const logger = console;

class LayoutsView extends LayoutIndexView {

    setup() {
		logger.debug('>>> Entering setup()');
        const setId = this.setId = this.options.layoutSetId;

		logger.debug(`setup(): setId → ${setId}`);
        this.baseUrl = `#LayoutSet/editLayouts/id=${setId}`;

		logger.debug(`setup(): this.baseUrl → ${this.baseUrl}`);
        super.setup();

        this.wait(
            this.getModelFactory()
                .create('LayoutSet')
                .then(m => {
                    this.sModel = m;
                    m.id = setId;
					logger.debug(`setup(): this.sModel → ${this.sModel}`);
					logger.debug(`setup(): m.id → ${m.id}`);

                    return m.fetch();
                })
        );
		logger.info(`setup(): API call took ${Date.now() - _start_setup} ms`);
    }

    getLayoutScopeDataList() {
		logger.debug('>>> Entering getLayoutScopeDataList()');
        const dataList = [];
        const list = this.sModel.get('layoutList') || [];
		logger.debug(`getLayoutScopeDataList(): dataList → ${dataList}`);
		logger.debug(`getLayoutScopeDataList(): list → ${list}`);

        const scopeList = [];

        list.forEach(item => {
            const arr = item.split('.');
			logger.debug(`getLayoutScopeDataList(): arr → ${arr}`);
            const scope = arr[0];

            if (scopeList.includes(scope)) {
                return;
            }

            scopeList.push(scope);
        });

        scopeList.forEach(scope => {
            const o = {};

            o.scope = scope;
			logger.debug(`getLayoutScopeDataList(): o.scope → ${o.scope}`);
			logger.debug(`getLayoutScopeDataList(): o.typeDataList → ${o.typeDataList}`);
            o.url = this.baseUrl + '&scope=' + scope;
			logger.debug(`getLayoutScopeDataList(): o.url → ${o.url}`);
            o.typeDataList = [];

            const typeList = [];

            list.forEach(item => {
                const [scope, type] = item.split('.');

                if (scope !== o.scope) {
                    return;
                }

                typeList.push(type);
            });

            typeList.forEach(type => {
                o.typeDataList.push({
                    type: type,
                    url: `${this.baseUrl}&scope=${scope}&type=${type}`,
                    label: this.translateLayoutName(type, scope),
                });
            });

            o.typeList = typeList;
			logger.debug(`getLayoutScopeDataList(): o.typeList → ${o.typeList}`);

            dataList.push(o);
        });

		logger.debug('<<< Exiting getLayoutScopeDataList()');
        return dataList;
    }

    getHeaderHtml() {
		logger.debug('>>> Entering getHeaderHtml()');
        const separatorHtml = ' <span class="breadcrumb-separator"><span></span></span> ';

		logger.debug('<<< Exiting getHeaderHtml()');
        return $('<span>')
            .append(
                $('<a>')
                    .attr('href', '#LayoutSet')
                    .text(this.translate('LayoutSet', 'scopeNamesPlural')),
                separatorHtml,
                $('<a>')
                    .attr('href', '#LayoutSet/view/' + this.sModel.id)
                    .text(this.sModel.get('name')),
                separatorHtml,
                $('<span>')
                    .text(this.translate('Edit Layouts', 'labels', 'LayoutSet'))
            )
            .get(0).outerHTML;
    }

    navigate(scope, type) {
		logger.debug(`>>> Entering navigate(scope=${scope},type=${type})`);
        const url = '#LayoutSet/editLayouts/id=' + this.setId + '&scope=' + scope + '&type=' + type;

		logger.debug(`navigate(scope=${scope},type=${type}): url → ${url}`);
        this.getRouter().navigate(url, {trigger: false});
		logger.debug(`<<< Exiting navigate(scope=${scope},type=${type})`);
    }
}

export default LayoutsView;
