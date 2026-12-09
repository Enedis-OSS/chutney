/*
 * SPDX-FileCopyrightText: 2017-2026 Enedis
 *
 * SPDX-License-Identifier: Apache-2.0
 *
 */

package fr.enedis.chutney.action.function;

import fr.enedis.chutney.action.spi.SpelFunction;
import jakarta.xml.soap.MessageFactory;
import jakarta.xml.soap.SOAPElement;
import jakarta.xml.soap.SOAPEnvelope;
import jakarta.xml.soap.SOAPException;
import jakarta.xml.soap.SOAPHeader;
import jakarta.xml.soap.SOAPMessage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import org.apache.commons.lang3.StringUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.w3c.dom.Node;

public class SoapFunction {
    private static final Logger LOGGER = LoggerFactory.getLogger(SoapFunction.class);

    private static final String WSSE_NAMESPACE =
        "http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd";

    private static final String WSSE_USERNAME_TOKEN_PROFILE_PASSWORD_TEXT  =
        "http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordText";

    public static final String SECURITY = "Security";
    public static final String USERNAME_TOKEN = "UsernameToken";
    public static final String USERNAME = "Username";
    public static final String WSSE = "wsse";
    public static final String PASSWORD = "Password";

    @Deprecated
    @SpelFunction
    public static String getSoapBody(final String login, final String password, final String body) {
        return soapInsertWSUsernameToken(login, password, body);
    }

    @SpelFunction
    public static String soapInsertWSUsernameToken(final String user, final String password, final String envelope) {
        if (envelope != null && StringUtils.isNotBlank(user)) {
            try {
                MessageFactory messageFactory = MessageFactory.newInstance();
                SOAPMessage message = messageFactory.createMessage(null, new ByteArrayInputStream(envelope.getBytes(StandardCharsets.UTF_8)));
                SOAPEnvelope soapEnvelope = message.getSOAPPart().getEnvelope();

                SOAPHeader header = soapEnvelope.getHeader();
                if (header == null) {
                    header = soapEnvelope.addHeader();
                }
                SOAPElement security = findChildElement(header, SECURITY);
                if (security == null) {
                    security = header.addChildElement(SECURITY, WSSE, WSSE_NAMESPACE);
                }
                SOAPElement usernameToken = findChildElement(security, USERNAME_TOKEN);
                if (usernameToken == null) {
                    usernameToken = security.addChildElement(USERNAME_TOKEN, WSSE);
                } else {
                    clearChildren(usernameToken);
                }

                populateUsernameToken(usernameToken, soapEnvelope, user, password);


                message.saveChanges();


                return toXmlString(message);

            } catch (Exception e) {
                LOGGER.error(e.getMessage(), e);
            }
        }
        return envelope;
    }

    private static String toXmlString(SOAPMessage soapMessage) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            soapMessage.writeTo(out);
            return out.toString(StandardCharsets.UTF_8);
        } catch (Exception e) {
            LOGGER.error(e.getMessage(), e);
            return "";
        }
    }

    private static SOAPElement findChildElement(SOAPElement parent, String localName) {
        Iterator<?> iterator = parent.getChildElements();
        while (iterator.hasNext()) {
            Object obj = iterator.next();
            if (obj instanceof SOAPElement element && localName.equals(element.getLocalName()) && SoapFunction.WSSE_NAMESPACE.equals(element.getNamespaceURI())) {
                return element;
            }
        }
        return null;
    }

    private static void clearChildren(SOAPElement element) {
        Node child = element.getFirstChild();
        while (child != null) {
            Node next = child.getNextSibling();
            element.removeChild(child);
            child = next;
        }
    }

    private static void populateUsernameToken(SOAPElement usernameToken, SOAPEnvelope soapEnvelope, String user, String password) throws SOAPException {
        usernameToken.addChildElement(USERNAME, WSSE).addTextNode(user);
        SOAPElement passwordElement = usernameToken.addChildElement(PASSWORD, WSSE);
        passwordElement.addAttribute(soapEnvelope.createName("Type"), WSSE_USERNAME_TOKEN_PROFILE_PASSWORD_TEXT );
        passwordElement.addTextNode(password);
    }

}
