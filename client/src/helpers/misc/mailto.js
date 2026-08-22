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

import {inject} from 'di';
import Settings from 'models/settings';
import Preferences from 'models/preferences';
import AclManager from 'acl-manager';
const logger = console;

class MailtoHelper {

    /**
     * @type {Settings}
     */
    @inject(Settings)
    config

    /**
     * @type {Preferences}
     */
    @inject(Preferences)
    preferences

    /**
     * @type {AclManager}
     */
    @inject(AclManager)
    acl

    /**
     * Whether mailto should be used.
     *
     * @return {boolean}
     */
    toUse() {
		logger.debug('>>> Entering toUse()');
		logger.debug('<<< Exiting toUse()');
        return this.config.get('emailForceUseExternalClient') ||
            this.preferences.get('emailUseExternalClient') ||
            !this.acl.checkScope('Email', 'create');
    }

    /**
     * Compose a mailto link.
     *
     * @param {Record} attributes
     * @return {string}
     */
    composeLink(attributes) {
		logger.debug(`>>> Entering composeLink(attributes=${attributes})`);
        let link = 'mailto:';

		logger.debug(`composeLink(attributes=${attributes}): link → ${link}`);
        link += (attributes.to || '').split(';').join(',');

        const params = {};

        if (attributes.cc) {
            params.cc = attributes.cc.split(';').join(',');
        }

        let bcc = this.config.get('outboundEmailBccAddress');
		logger.debug(`composeLink(attributes=${attributes}): bcc → ${bcc}`);

        if (attributes.bcc) {
            if (!bcc) {
                bcc = '';
            } else {
                bcc += ';';
            }

            bcc += attributes.bcc;
        }

        if (bcc) {
            params.bcc = bcc.split(';').join(',');
        }

        if (attributes.name) {
            params.subject = attributes.name;
			logger.debug(`composeLink(attributes=${attributes}): params.subject → ${params.subject}`);
        }

        if (attributes.body) {
            params.body = /** @type {string} */attributes.body;
			logger.debug(`composeLink(attributes=${attributes}): params.body → ${params.body}`);

            if (attributes.isHtml) {
                params.body = this.htmlToPlain(params.body);
            }

            if (params.body.length > 700) {
                params.body = params.body.substring(0, 700) + '...';
            }
        }

        if (attributes.inReplyTo) {
            params['In-Reply-To'] = attributes.inReplyTo;
        }

        let part = '';
		logger.debug(`composeLink(attributes=${attributes}): part → ${part}`);

        for (const key in params) {
            if (part !== '') {
                part += '&';
            }
            else {
                part += '?';
            }

            part += key + '=' + encodeURIComponent(params[key]);
        }

        link += part;

		logger.debug(`<<< Exiting composeLink(attributes=${attributes})`);
        return link;
    }

    /**
     * @private
     * @param {string} text
     * @returns {string}
     */
    htmlToPlain(text) {
		logger.debug(`>>> Entering htmlToPlain(text=${text})`);
        text = text || '';

		logger.debug(`htmlToPlain(text=${text}): text → ${text}`);
        let value = text.replace(/<br\s*\/?>/mg, '\n');

        value = value.replace(/<\/p\s*\/?>/mg, '\n\n');
		logger.debug(`htmlToPlain(text=${text}): value → ${value}`);

        const $div = $('<div>').html(value);

        $div.find('style').remove();
        $div.find('link[ref="stylesheet"]').remove();

        value =  $div.text();

		logger.debug(`<<< Exiting htmlToPlain(text=${text})`);
        return value;
    }
}

export default MailtoHelper;
