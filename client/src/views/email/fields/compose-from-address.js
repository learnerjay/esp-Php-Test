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

import BaseFieldView from 'views/fields/base';
import Select from 'ui/select';
const logger = console;

export default class extends BaseFieldView {

    detailTemplate = 'email/fields/email-address-varchar/detail'
    editTemplate = 'email/fields/compose-from-address/edit'

    data() {
		logger.debug('>>> Entering data()');
        let noSmtpMessage = this.translate('noSmtpSetup', 'messages', 'Email');

		logger.debug(`data(): noSmtpMessage → ${noSmtpMessage}`);
        const linkHtml = $('<a>')
            .attr('href', '#EmailAccount')
            .text(this.translate('EmailAccount', 'scopeNamesPlural'))
            .get(0).outerHTML;

		logger.debug(`data(): linkHtml → ${linkHtml}`);
        noSmtpMessage = noSmtpMessage.replace('{link}', linkHtml);

		logger.debug('<<< Exiting data()');
        return {
            list: this.list,
            noSmtpMessage: noSmtpMessage,
            ...super.data(),
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.nameHash = {...(this.model.get('nameHash') || {})};
        this.typeHash = this.model.get('typeHash') || {};
        this.idHash = this.model.get('idHash') || {};

        this.list = this.getUser().get('emailAddressList') || [];
		logger.debug('<<< Exiting setup()');
    }

    afterRenderEdit() {
		logger.debug('>>> Entering afterRenderEdit()');
        if (this.$element.length) {
            Select.init(this.$element);
			logger.debug('<<< Exiting afterRenderEdit()');
        }
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        if (this.isDetailMode()) {
            const address = this.model.get(this.name);
			logger.debug(`getValueForDisplay(): address → ${address}`);

		logger.debug('<<< Exiting getValueForDisplay()');
            return this.getDetailAddressHtml(address);
        }

        return super.getValueForDisplay();
    }

    getDetailAddressHtml(address) {
		logger.debug(`>>> Entering getDetailAddressHtml(address=${address})`);
        if (!address) {
            return '';
        }

        const name = this.nameHash[address] || null;
		logger.debug(`getDetailAddressHtml(address=${address}): name → ${name}`);

        const entityType = this.typeHash[address] || null;
        const id = this.idHash[address] || null;
		logger.debug(`getDetailAddressHtml(address=${address}): id → ${id}`);

        if (id && name) {
            return $('<div>')
                .append(
                    $('<a>')
                        .attr('href', `#${entityType}/view/${id}`)
                        .attr('data-scope', entityType)
                        .attr('data-id', id)
                        .text(name),
                    ' ',
                    $('<span>').addClass('text-muted chevron-right'),
                    ' ',
                    $('<span>').text(address)
                )
                .get(0).outerHTML;
        }

        const $div = $('<div>');

        if (name) {
            $div.append(
                $('<span>')
                    .addClass('email-address-line')
                    .text(name)
                    .append(
                        ' ',
                        $('<span>').addClass('text-muted chevron-right'),
                        ' ',
                        $('<span>').text(address)
                    )
            );

            return $div.get(0).outerHTML;
        }

        $div.append(
            $('<span>')
                .addClass('email-address-line')
                .text(address)
        )

		logger.debug(`<<< Exiting getDetailAddressHtml(address=${address})`);
        return $div.get(0).outerHTML;
    }
}
