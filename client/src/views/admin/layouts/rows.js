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

import LayoutBaseView from 'views/admin/layouts/base';
const logger = console;

/**
 * @abstract
 */
class LayoutRowsView extends LayoutBaseView {

    template = 'admin/layouts/rows'

    dataAttributeList = null
    dataAttributesDefs = {}
    editable = false

    data() {
		logger.info('>>> Entering data()');
		logger.info('<<< Exiting data()');
        return {
            scope: this.scope,
            type: this.type,
            buttonList: this.buttonList,
            enabledFields: this.enabledFields,
            disabledFields: this.disabledFields,
            layout: this.rowLayout,
            dataAttributeList: this.dataAttributeList,
            dataAttributesDefs: this.dataAttributesDefs,
            editable: this.editable,
        };
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.itemsData = {};

        super.setup();
		logger.debug(`setup(): this.itemsData → ${this.itemsData}`);

        this.events['click a[data-action="editItem"]'] = e => {
            const name = $(e.target).closest('li').data('name');

            this.editRow(name);
        };

        this.on('update-item', (name, attributes) => {
            this.itemsData[name] = Espo.Utils.cloneDeep(attributes);
        });

        Espo.loader.require('res!client/css/misc/layout-manager-rows.css', styleCss => {
            this.$style = $('<style>').html(styleCss).appendTo($('body'));
        });
		logger.info('<<< Exiting setup()');
    }

    onRemove() {
		logger.info('>>> Entering onRemove()');
        if (this.$style) {
            this.$style.remove();
			logger.info('<<< Exiting onRemove()');
        }
    }

    editRow(name) {
		logger.info(`>>> Entering editRow(name=${name})`);
        const attributes = Espo.Utils.cloneDeep(this.itemsData[name] || {});
        attributes.name = name;
		logger.debug(`editRow(name=${name}): attributes → ${attributes}`);
		logger.debug(`editRow(name=${name}): attributes.name → ${attributes.name}`);

        this.openEditDialog(attributes)
		logger.info(`<<< Exiting editRow(name=${name})`);
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        $('#layout ul.enabled, #layout ul.disabled').sortable({
            cursor: 'grabbing',
            connectWith: '#layout ul.connected',
            update: e => {
                if (!$(e.target).hasClass('disabled')) {
                    this.onDrop(e);
                    this.setIsChanged();
                }
            },
        });

        this.$el.find('.enabled-well').focus();
		logger.info('<<< Exiting afterRender()');
    }

    onDrop(e) {}

    fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_106 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_106} ms`);
        const layout = [];

        $("#layout ul.enabled > li").each((i, el) => {
            const o = {};

            const name = $(el).data('name');
			logger.debug(`fetch(): name → ${name}`);

            const attributes = this.itemsData[name] || {};
            attributes.name = name;
			logger.debug(`fetch(): attributes.name → ${attributes.name}`);

            this.dataAttributeList.forEach(attribute => {
                const defs = this.dataAttributesDefs[attribute] || {};

                if (defs.notStorable) {
                    return;
                }

                const value = attributes[attribute] || null;

                if (value) {
                    o[attribute] = value;
                }
            });

            layout.push(o);
        });

		logger.info('<<< Exiting fetch()');
        return layout;
    }

    /**
     * @protected
     * @param {Object|Array} layout
     * @return {boolean}
     */
    validate(layout) {
        if (layout.length === 0) {
            Espo.Ui.error(this.translate('cantBeEmpty', 'messages', 'LayoutManager'));

            return false;
        }

        return true;
    }
}

export default LayoutRowsView;
