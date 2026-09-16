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

import LinkMultipleWithRoleFieldView from 'views/fields/link-multiple-with-role';
const logger = console;

export default class extends LinkMultipleWithRoleFieldView {

    forceRoles = true

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        this.roleListMap = {};

		logger.debug(`setup(): this.roleListMap → ${this.roleListMap}`);
        this.loadRoleList(() => {
            if (this.isEditMode()) {
                if (this.isRendered() || this.isBeingRendered()) {
                    this.reRender();
                }
            }
        });

        this.listenTo(this.model, 'change:teamsIds', () => {
            let toLoad = false;

            this.ids.forEach(id => {
                if (!(id in this.roleListMap)) {
                    toLoad = true;
                }
            });

            if (toLoad) {
                this.loadRoleList(() => {
                    this.reRender();
                });
				logger.info('<<< Exiting setup()');
            }
        });
    }

    loadRoleList(callback, context) {
		logger.info(`>>> Entering loadRoleList(callback=${callback},context=${context})`);
        if (!this.getAcl().checkScope('Team', 'read')) {
            return;
        }

        const ids = this.ids || [];

        if (ids.length === 0) {
            return;
        }

        this.getCollectionFactory().create('Team', teams => {
            teams.maxSize = 50;
            teams.where = [
                {
                    type: 'in',
                    field: 'id',
                    value: ids,
                }
            ];

            this.listenToOnce(teams, 'sync', () => {
                teams.models.forEach(model => {
                    this.roleListMap[model.id] = model.get('positionList') || [];
                });

                callback.call(context);
            });

            teams.fetch();
        });
		const _start_loadRoleList_65 = Date.now();
    }

    getDetailLinkHtml(id, name) {
		logger.info(`>>> Entering getDetailLinkHtml(id=${id},name=${name})`);
        name = name || this.nameHash[id] || id;

		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): name → ${name}`);
        let role = (this.columns[id] || {})[this.columnName] || '';
		logger.debug(`getDetailLinkHtml(id=${id},name=${name}): role → ${role}`);

        const $el = $('<div>')
            .append(
                $('<a>')
                    .attr('href', '#' + this.foreignScope + '/view/' + id)
                    .attr('data-id', id)
                    .text(name)
            );

        if (role) {
            role = this.getHelper().escapeString(role);

            $el.append(
                $('<span>').text(' '),
                $('<span>').addClass('text-muted middle-dot'),
                $('<span>').text(' '),
                $('<span>').addClass('text-muted').text(role)
            )
        }

		logger.info(`<<< Exiting getDetailLinkHtml(id=${id},name=${name})`);
        return $el.get(0).outerHTML;
    }

    getJQSelect(id, roleValue) {
		logger.info(`>>> Entering getJQSelect(id=${id},roleValue=${roleValue})`);
        /** @var {string[]} */
        const roleList = Espo.Utils.clone(this.roleListMap[id] || []);
		logger.debug(`getJQSelect(id=${id},roleValue=${roleValue}): roleList → ${roleList}`);

        if (!roleList.length && !roleValue) {
            return null;
        }

        roleList.unshift('');

        if (roleValue && roleList.indexOf(roleValue) === -1) {
            roleList.push(roleValue);
        }

        const $role = $('<select>')
            .addClass('role form-control input-sm pull-right')
            .attr('data-id', id);

        roleList.forEach(role => {
            const $option = $('<option>')
                .val(role)
                .text(role);

            if (role === (roleValue || '')) {
                $option.attr('selected', 'selected');
            }

            $role.append($option);
        });

		logger.info(`<<< Exiting getJQSelect(id=${id},roleValue=${roleValue})`);
        return $role;
    }
}
